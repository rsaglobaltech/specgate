package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.Disposable
import com.intellij.openapi.actionSystem.ActionManager
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.DefaultActionGroup
import com.intellij.openapi.project.DumbAwareAction
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.SimpleToolWindowPanel
import com.intellij.ui.ColoredListCellRenderer
import com.intellij.ui.SimpleTextAttributes
import com.intellij.ui.components.JBList
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.MAX_LINE_LENGTH_WORD_WRAP
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.TopGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.StatusText
import com.intellij.util.ui.UIUtil
import com.rsaglobaltech.specgate.cli.Archived
import com.rsaglobaltech.specgate.cli.Change
import com.rsaglobaltech.specgate.cli.Changes
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.Requirement
import java.awt.BorderLayout
import javax.swing.DefaultListModel
import javax.swing.JComponent
import javax.swing.JList
import javax.swing.JPanel
import javax.swing.ListSelectionModel

/**
 * The open changes, from `specgate change list --json` and the requirements
 * `status` gives each: how far each is, its files, and Archive once every
 * requirement is delivered, after a preview of what archiving writes.
 * New Change runs `specgate propose`.
 */
class ChangesPanel(
    private val project: Project,
    private val onTitle: (String) -> Unit,
) : SimpleToolWindowPanel(true, true), Disposable {
    private val store = ProjectStore.of(project)
    private val commands = Commands(project)
    private val model = DefaultListModel<Change>()
    internal val list = JBList(model)
    private val detail = WidthTracking()
    private val header = JPanel(BorderLayout()).apply { border = JBUI.Borders.empty(10, 12, 8, 12) }

    /** A dry run waiting for a person to confirm it, per change. */
    internal val previews = mutableMapOf<String, Archived>()
    private val refusals = mutableMapOf<String, Outcome.Failed>()
    private var busy: String? = null
    private var wanted: String? = null

    // Before init: init fills the panel, and a later initializer would wipe what it set.
    private var requirements: List<Requirement> = emptyList()

    init {
        list.selectionMode = ListSelectionModel.SINGLE_SELECTION
        list.cellRenderer = Renderer()
        list.addListSelectionListener { if (!it.valueIsAdjusting) show(list.selectedValue) }
        setContent(JPanel(BorderLayout()).apply {
            add(header, BorderLayout.NORTH)
            add(splitView(list, detail, "Specgate.changes.split", 0.35f), BorderLayout.CENTER)
        })
        toolbar = ActionManager.getInstance()
            .createActionToolbar(
                "SpecgateChanges",
                DefaultActionGroup(NewChangeAction(), RefreshAction(store::reload), SettingsAction(project)),
                true,
            )
            .also { it.targetComponent = this }
            .component
        project.messageBus.connect(this).subscribe(ProjectStore.TOPIC, object : ProjectStore.Listener {
            override fun changed() = render()
            override fun loading(busy: Boolean) = list.setPaintBusy(busy)
        })
        show(null)
        render()
    }

    private fun render() {
        when (val outcome = store.last?.changes) {
            is Outcome.Ok -> fill(outcome.value, store.status?.requirements ?: emptyList())
            is Outcome.Failed -> showEmpty(outcome.message, outcome.fix)
            null -> Unit
        }
    }

    fun select(change: String) {
        val index = (0 until model.size()).firstOrNull { model[it].id == change }
        if (index == null) {
            wanted = change
            return
        }
        list.selectedIndex = index
        list.ensureIndexIsVisible(index)
    }

    /** From the next card: select the change and preview its archive. */
    fun archive(change: String) {
        select(change)
        preview(change)
    }

    /** Internal for the snapshot test. */
    internal fun fill(c: Changes, reqs: List<Requirement>) {
        requirements = reqs
        val selected = wanted ?: list.selectedValue?.id
        onTitle(if (c.open.isEmpty()) "Changes" else "Changes (${c.open.size})")
        header.removeAll()
        header.add(summary(c), BorderLayout.CENTER)
        header.revalidate()
        header.repaint()
        model.clear()
        c.open.forEach(model::addElement)
        previews.keys.retainAll(c.open.map { it.id }.toSet())
        if (model.isEmpty) {
            list.emptyText.clear()
            list.emptyText.appendLine("No open change.")
            list.emptyText.appendLine("New Change opens one with specgate propose.", SimpleTextAttributes.LINK_ATTRIBUTES) { newChange() }
            show(null)
            return
        }
        val match = (0 until model.size()).firstOrNull { model[it].id == selected }
        if (match != null) wanted = null
        list.selectedIndex = match ?: 0
        show(list.selectedValue)
    }

    private fun showEmpty(message: String, fix: String?) {
        model.clear()
        header.removeAll()
        list.emptyText.clear()
        list.emptyText.appendLine(message)
        fix?.let { list.emptyText.appendLine(it, StatusText.DEFAULT_ATTRIBUTES, null) }
        show(null)
    }

    private fun summary(c: Changes): JComponent = panel {
        row {
            label(if (c.open.size == 1) "1 open change" else "${c.open.size} open changes")
                .applyToComponent { font = JBFont.h3().asBold() }
            label("${c.archived} archived").applyToComponent { foreground = UIUtil.getContextHelpForeground() }
                .align(AlignX.RIGHT)
        }
        row {
            button("New Change…") { newChange() }.applyToComponent { icon = SpecgateIcons.Change }
        }
    }

    // ── One change ───────────────────────────────────────────────────────────

    private fun reqsOf(change: String) = requirements.filter { it.change == change }

    private fun show(c: Change?) {
        detail.set(if (c == null) panel { } else changeDetail(c)) // null: the list is empty and says why
    }

    private fun changeDetail(c: Change): JComponent {
        val reqs = reqsOf(c.id)
        val delivered = reqs.count { Kind.of(it) == Kind.DONE }
        val pending = reqs.filter { Kind.of(it) != Kind.DONE }
        val dir = "docs/specs/changes/${c.id}"
        val preview = previews[c.id]
        val refusal = refusals[c.id]
        return panel {
            title(c.id, listOfNotNull(c.kind, c.rigor, c.status.ifEmpty { null }).joinToString(" · "), SpecgateIcons.Change)

            row {
                label(if (reqs.isEmpty()) "No requirement yet" else "$delivered of ${reqs.size} requirements delivered")
                    .applyToComponent { font = JBFont.label().asBold() }
            }
            if (reqs.isNotEmpty()) {
                row {
                    cell(SegmentBar().apply {
                        set(reqs.groupingBy { Kind.of(it) }.eachCount().entries
                            .sortedBy { Kind.entries.size - it.key.ordinal }
                            .map { Palette.of(it.key) to it.value })
                    }).align(AlignX.FILL)
                }
            }
            row {
                comment("${c.completedTasks} of ${c.totalTasks} tasks ticked · ${c.deltaCount} delta${if (c.deltaCount == 1) "" else "s"}")
            }

            // The action next: first, where it is seen without scrolling.
            if (refusal != null) {
                row { cell(banner(Palette.red, "Archive refused", refusal.message, refusal.fix)).align(AlignX.FILL) }
            }
            when {
                preview != null -> row { cell(previewCard(c.id, preview)).align(AlignX.FILL) }.topGap(TopGap.SMALL)
                pending.isEmpty() && reqs.isNotEmpty() -> row {
                    cell(
                        card(Palette.green) {
                            row { label("Ready to archive").applyToComponent { font = JBFont.label().asBold(); foreground = Palette.green } }
                            row {
                                comment(
                                    "Every requirement passed the gate. Archiving merges the deltas into the specification, " +
                                        "syncs traceability and moves the change to the archive.",
                                    MAX_LINE_LENGTH_WORD_WRAP,
                                )
                            }
                            row {
                                button(if (busy == c.id) "Previewing…" else "Preview Archive…") { preview(c.id) }
                                    .applyToComponent { isEnabled = busy == null; icon = SpecgateIcons.Archive }
                                    .primary()
                            }
                        },
                    ).align(AlignX.FILL)
                }.topGap(TopGap.SMALL)
                else -> row {
                    comment(
                        if (reqs.isEmpty()) "Archive once its delta has requirements and every one is delivered."
                        else "Archive once every requirement is delivered: ${pending.joinToString(", ") { it.id }} left.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }.topGap(TopGap.SMALL)
            }

            if (reqs.isNotEmpty()) {
                group("Requirements", indent = false) {
                    for (r in reqs) {
                        row {
                            icon(Kind.of(r).icon).gap(RightGap.SMALL)
                            link(r.id) { SpecgateWindow.showRequirement(project, r.id) }.gap(RightGap.SMALL)
                            label(r.title).resizableColumn()
                        }
                    }
                }
            }

            val files = listOf("discover.md", "proposal.md", "design.md", "tasks.md").map { "$dir/$it" }.filter { commands.exists(it) }
            val deltas = (reqs.mapNotNull { it.capability }.distinct() + c.id).map { "$dir/specs/$it/spec.md" }
                .distinct().filter { commands.exists(it) }
            if (files.isNotEmpty() || deltas.isNotEmpty()) {
                group("Files", indent = false) {
                    if (files.isNotEmpty()) row { files.forEach { f -> link(f.substringAfterLast('/')) { commands.open(f) }.gap(RightGap.SMALL) } }
                    deltas.forEach { f -> row { link(f.removePrefix("$dir/")) { commands.open(f) } } }
                }
            }
        }
    }

    /** What `archive --dry-run` says it will write, and the button that does it. */
    private fun previewCard(change: String, a: Archived): JComponent = Card(Palette.purple).apply {
        add(
            panel {
                row { label("Archiving $change").applyToComponent { font = JBFont.label().asBold(); foreground = Palette.purple } }
                row {
                    text(
                        listOfNotNull(
                            a.added.takeIf { it > 0 }?.let { "<b>$it</b> added" },
                            a.modified.takeIf { it > 0 }?.let { "<b>$it</b> modified" },
                            a.removed.takeIf { it > 0 }?.let { "<b>$it</b> removed" },
                        ).joinToString(", ").ifEmpty { "No requirement changes" } + " in the specification" +
                            (a.archivedAs?.let { ", archived as <code>$it</code>" } ?: "") + ".",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                if (a.writes.isNotEmpty()) {
                    row { label("Writes").applyToComponent { foreground = UIUtil.getContextHelpForeground() } }
                    a.writes.forEach { f -> row { link(f) { commands.open(f) } } }
                }
                if (a.deletes.isNotEmpty()) {
                    row { label("Deletes").applyToComponent { foreground = UIUtil.getContextHelpForeground() } }
                    a.deletes.forEach { f -> row { label(f) } }
                }
                a.warnings.forEach { w ->
                    row { text("<span style='color:${com.intellij.ui.ColorUtil.toHtmlColor(Palette.amber)}'>⚠</span> ${escape(w.message)}", MAX_LINE_LENGTH_WORD_WRAP) }
                    w.fix?.let { row { comment(escape(it), MAX_LINE_LENGTH_WORD_WRAP) } }
                }
                row {
                    button(if (busy == change) "Archiving…" else "Archive") { archiveNow(change) }
                        .applyToComponent { isEnabled = busy == null; icon = SpecgateIcons.Archive }
                        .primary().gap(RightGap.COLUMNS)
                    link("Cancel") {
                        previews.remove(change)
                        show(list.selectedValue)
                    }
                }.topGap(TopGap.SMALL)
            }.apply { isOpaque = false },
            BorderLayout.CENTER,
        )
    }

    private fun preview(change: String) {
        busy = change
        refusals.remove(change)
        show(list.selectedValue)
        commands.run(
            "Previewing the archive of $change",
            { it.archive(change, dryRun = true) },
            failed = {
                busy = null
                refusals[change] = it
                show(list.selectedValue)
            },
        ) { a ->
            busy = null
            previews[change] = a
            show(list.selectedValue)
        }
    }

    private fun archiveNow(change: String) {
        busy = change
        show(list.selectedValue)
        commands.run(
            "Archiving $change",
            { it.archive(change, dryRun = false) },
            "docs/specs/traceability.md",
            failed = {
                busy = null
                previews.remove(change)
                refusals[change] = it
                show(list.selectedValue)
            },
        ) { a ->
            busy = null
            previews.remove(change)
            commands.notify(
                "<b>$change archived</b>${a.archivedAs?.let { " as $it" } ?: ""}: ${a.added} requirement(s) now in the specification.",
            )
            a.writes.firstOrNull { it.endsWith("spec.md") }?.let { commands.open(it) }
        }
    }

    private fun newChange() {
        val dialog = NewChangeDialog(project)
        if (!dialog.showAndGet()) return
        val id = dialog.changeId
        commands.run("Opening change $id", { it.propose(id, dialog.kind, dialog.capability) }) { p ->
            wanted = p.id
            commands.notify(
                "<b>${p.id}</b> opened" + (if (p.reqRange.size == 2) ", ${p.reqRange[0]}–${p.reqRange[1]} reserved" else "") +
                    ". Write its delta: each requirement, its scenario and its kind.",
            )
            p.created.firstOrNull { it.endsWith("/spec.md") }?.let { commands.open(it) }
        }
    }

    override fun dispose() = Unit

    private inner class NewChangeAction : DumbAwareAction("New Change…", "Open a change with specgate propose", SpecgateIcons.Change) {
        override fun actionPerformed(e: AnActionEvent) = newChange()
        override fun getActionUpdateThread() = ActionUpdateThread.EDT
    }

    private inner class Renderer : ColoredListCellRenderer<Change>() {
        override fun customizeCellRenderer(list: JList<out Change>, value: Change?, index: Int, selected: Boolean, focus: Boolean) {
            if (value == null) return
            border = JBUI.Borders.empty(5, 10)
            val reqs = reqsOf(value.id)
            val done = reqs.count { Kind.of(it) == Kind.DONE }
            icon = if (reqs.isNotEmpty() && done == reqs.size) SpecgateIcons.Archive else SpecgateIcons.Change
            append(value.id, SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES)
            append(
                if (reqs.isEmpty()) "  no requirement yet" else "  $done/${reqs.size} delivered",
                if (reqs.isNotEmpty() && done == reqs.size) SimpleTextAttributes(SimpleTextAttributes.STYLE_PLAIN, Palette.green)
                else SimpleTextAttributes.GRAYED_ATTRIBUTES,
            )
            value.kind?.let { append("  · $it", SimpleTextAttributes.GRAYED_SMALL_ATTRIBUTES) }
            iconTextGap = JBUI.scale(6)
        }
    }
}

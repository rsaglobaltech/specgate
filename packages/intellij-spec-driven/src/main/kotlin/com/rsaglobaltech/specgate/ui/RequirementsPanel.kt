package com.rsaglobaltech.specgate.ui

import com.intellij.find.FindManager
import com.intellij.find.findInProject.FindInProjectManager
import com.intellij.ide.DataManager
import com.intellij.notification.NotificationType
import com.intellij.openapi.Disposable
import com.intellij.openapi.actionSystem.ActionManager
import com.intellij.openapi.actionSystem.DefaultActionGroup
import com.intellij.openapi.ide.CopyPasteManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.SimpleToolWindowPanel
import com.intellij.ui.ColorUtil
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
import com.rsaglobaltech.specgate.cli.Next
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.ProjectStatus
import com.rsaglobaltech.specgate.cli.Requirement
import java.awt.BorderLayout
import java.awt.datatransfer.StringSelection
import javax.swing.DefaultListModel
import javax.swing.JComponent
import javax.swing.JList
import javax.swing.JPanel
import javax.swing.ListSelectionModel

/**
 * What is left, requirement by requirement, from `specgate status --json`:
 * a bar of how much is delivered, the next command, and each requirement
 * grouped by what it still needs. Apply runs the gate for one of them.
 */
class RequirementsPanel(
    private val project: Project,
    private val onTitle: (String) -> Unit,
) : SimpleToolWindowPanel(true, true), Disposable {
    private val store = ProjectStore.of(project)
    private val commands = Commands(project)
    private val model = DefaultListModel<ReqRow>()
    internal val list = JBList(model)
    private val detail = WidthTracking()
    private val header = JPanel(BorderLayout()).apply { border = JBUI.Borders.empty(10, 12, 8, 12) }

    /** The last refusal of Apply, per requirement, shown in its detail until it is applied. */
    private val refusals = mutableMapOf<String, Outcome.Failed>()
    private var running: String? = null
    private var wanted: String? = null

    init {
        list.selectionMode = ListSelectionModel.SINGLE_SELECTION
        list.cellRenderer = Renderer()
        list.addListSelectionListener { if (!it.valueIsAdjusting) show(list.selectedValue) }
        setContent(JPanel(BorderLayout()).apply {
            add(header, BorderLayout.NORTH)
            add(splitView(list, detail, "Specgate.requirements.split", 0.5f), BorderLayout.CENTER)
        })
        toolbar = ActionManager.getInstance()
            .createActionToolbar("SpecgateRequirements", DefaultActionGroup(RefreshAction(store::reload), SettingsAction(project)), true)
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
        when (val outcome = store.last?.status) {
            is Outcome.Ok -> fill(outcome.value)
            is Outcome.Failed -> showEmpty(outcome.message, outcome.fix)
            null -> Unit
        }
    }

    fun select(requirement: String) {
        val key = "req:$requirement"
        val index = (0 until model.size()).firstOrNull { model[it].key == key }
        if (index == null) {
            wanted = key
            return
        }
        list.selectedIndex = index
        list.ensureIndexIsVisible(index)
    }

    /** Internal for the snapshot test, which paints the panel without a CLI. */
    internal fun fill(s: ProjectStatus) {
        val selected = wanted ?: list.selectedValue?.key
        onTitle(ReqRows.title(s))
        header.removeAll()
        header.add(summary(s), BorderLayout.CENTER)
        header.revalidate()
        header.repaint()
        model.clear()
        ReqRows.of(s).forEach(model::addElement)
        if (model.isEmpty) {
            list.emptyText.text = "No requirements yet."
            show(null)
            return
        }
        val match = (0 until model.size()).firstOrNull { model[it].key == selected }
        if (match != null) wanted = null
        val index = match ?: (0 until model.size()).first { model[it] !is ReqRow.Header }
        list.selectedIndex = index
        list.ensureIndexIsVisible(index)
        show(list.selectedValue)
    }

    private fun showEmpty(message: String, fix: String?) {
        model.clear()
        header.removeAll()
        onTitle(ReqRows.title(null))
        list.emptyText.clear()
        list.emptyText.appendLine(message)
        fix?.let { list.emptyText.appendLine(it, StatusText.DEFAULT_ATTRIBUTES, null) }
        show(null)
    }

    // ── The summary: how much is delivered, and the next command ─────────────

    private fun summary(s: ProjectStatus): JComponent {
        val counts = ReqRows.counts(s)
        val todo = s.total - (counts[Kind.DONE] ?: 0) - (counts[Kind.APPLY] ?: 0) - (counts[Kind.WAITING] ?: 0)
        val bar = SegmentBar().apply {
            set(
                listOf(
                    Palette.green to (counts[Kind.DONE] ?: 0),
                    Palette.brand to (counts[Kind.APPLY] ?: 0),
                    Palette.amber to (counts[Kind.WAITING] ?: 0),
                    Palette.grey to todo,
                ),
            )
        }
        val percent = if (s.total == 0) 0 else s.done * 100 / s.total
        return panel {
            row {
                label("${s.done} of ${s.total} delivered").applyToComponent { font = JBFont.h3().asBold() }
                label("$percent%").applyToComponent { foreground = UIUtil.getContextHelpForeground() }
                    .align(AlignX.RIGHT)
            }
            row { cell(bar).align(AlignX.FILL) }
            row {
                text(
                    legend(
                        Palette.green to "${counts[Kind.DONE] ?: 0} delivered",
                        Palette.brand to "${counts[Kind.APPLY] ?: 0} to apply",
                        Palette.amber to "${counts[Kind.WAITING] ?: 0} waiting",
                        Palette.grey to "$todo to build",
                    ),
                    MAX_LINE_LENGTH_WORD_WRAP,
                )
            }
            s.next?.let { next -> row { cell(nextCard(next)).align(AlignX.FILL) }.topGap(TopGap.SMALL) }
        }
    }

    /** "● 2 delivered  ● 1 to apply …" as text that wraps in a narrow window; a kind with none is left out. */
    private fun legend(vararg items: Pair<java.awt.Color, String>): String {
        val grey = ColorUtil.toHtmlColor(UIUtil.getContextHelpForeground())
        return items.filterNot { it.second.startsWith("0 ") }.joinToString("&nbsp;&nbsp;&nbsp; ") { (c, what) ->
            "<span style='color:${ColorUtil.toHtmlColor(c)}'>●</span>&nbsp;<span style='color:$grey'>${what.replace(" ", "&nbsp;")}</span>"
        }
    }

    private fun nextCard(next: Next): JComponent = NextCard().apply {
        add(
            panel {
                row {
                    icon(HexIcon(Palette.brandFill)).gap(RightGap.SMALL)
                    label("NEXT").applyToComponent { font = JBFont.small().asBold(); foreground = Palette.brand }
                }
                row {
                    label(next.command).applyToComponent { font = monoFont(); foreground = Palette.nextFg }.resizableColumn()
                    if (!next.placeholder && ReqRows.runnable(next.argv)) {
                        button("Run") { runNext(next) }.primary()
                    } else {
                        link("Copy") {
                            CopyPasteManager.getInstance().setContents(StringSelection(next.command))
                            commands.notify("Copied: ${next.command}")
                        }.applyToComponent { setForeground(Palette.brand) }
                    }
                }
            }.apply { isOpaque = false },
            BorderLayout.CENTER,
        )
    }

    private fun runNext(next: Next) {
        when (next.argv.firstOrNull()) {
            "apply" -> next.argv.getOrNull(1)?.let(::apply)
            "archive" -> next.argv.getOrNull(1)?.let { SpecgateWindow.archive(project, it) }
            "check" -> SpecgateWindow.runGate(project)
        }
    }

    // ── One requirement ──────────────────────────────────────────────────────

    private fun show(row: ReqRow?) {
        detail.set(
            when (row) {
                is ReqRow.Item -> requirementDetail(row.requirement)
                else -> panel { row { comment("Pick a requirement in the list.") } }
            },
        )
    }

    private fun requirementDetail(r: Requirement): JComponent {
        val kind = Kind.of(r)
        val refusal = refusals[r.id]
        val spec = ReqRows.specFiles(r).firstOrNull { commands.exists(it) }
        return panel {
            title(r.id, kind.label, kind.icon)
            row { text(escape(r.title), MAX_LINE_LENGTH_WORD_WRAP) }
            if (refusal != null) {
                row { cell(banner(Palette.red, "Apply refused", refusal.message, refusal.fix)).align(AlignX.FILL) }
            }
            if (kind != Kind.DONE) {
                row("Needs:") { label(r.needs.ifEmpty { kind.label }) }
            }
            r.change?.let { c -> row("Change:") { link(c) { SpecgateWindow.showChange(project, c) } } }
            r.capability?.let { c -> row("Capability:") { label(c) } }

            if (kind != Kind.DONE) {
                row {
                    val busy = running == r.id
                    when (kind) {
                        // An answer first: the gate cannot judge a scenario the spec does not say yet.
                        Kind.WAITING -> button("Answer Its Question") { SpecgateWindow.answerFor(project, r.id) }.primary()
                        Kind.APPLY -> button(if (busy) "Applying…" else "Apply") { apply(r.id) }
                            .applyToComponent { isEnabled = !busy }.primary()
                        else -> {
                            button("Implement with Agent…") { SpecgateWindow.implement(project, r.id) }.primary()
                                .gap(RightGap.COLUMNS)
                            button(if (busy) "Applying…" else "Apply") { apply(r.id) }.applyToComponent { isEnabled = !busy }
                        }
                    }
                }.topGap(TopGap.SMALL)
                row { comment(hint(kind, r.id), MAX_LINE_LENGTH_WORD_WRAP) }
            }
            row {
                if (spec != null) link("Open in spec") { commands.openAt(spec, r.id) }.gap(RightGap.COLUMNS)
                link("Find ${r.id} in project") { find(r.id) }
            }.topGap(TopGap.SMALL)
        }
    }

    private fun hint(kind: Kind, id: String) = when (kind) {
        Kind.WAITING -> "$id waits for an answer to its question. Once it is answered and reviewed, the spec says it and $id can be built."
        Kind.APPLY -> "Its test passes. Apply runs the gate for $id and marks it Implemented."
        else -> "Implement gives $id to your coding agent through the harness: a worktree, the agent, the gate. " +
            "Apply runs the gate yourself once a test names $id and passes."
    }

    private fun apply(id: String) {
        running = id
        refusals.remove(id)
        show(list.selectedValue)
        commands.run(
            "Applying $id: the gate",
            { it.apply(id) },
            cancellable = true,
            failed = {
                running = null
                refusals[id] = it
                show(list.selectedValue)
                commands.notify("$id not applied: ${it.message}", NotificationType.WARNING)
            },
        ) { a ->
            running = null
            commands.notify("${a.id} is ${a.status}: its test passed the gate.")
        }
    }

    private fun find(id: String) {
        val model = FindManager.getInstance(project).findInProjectModel.clone().apply {
            stringToFind = id
            isWholeWordsOnly = true
            isCaseSensitive = true
            isRegularExpressions = false
        }
        FindInProjectManager.getInstance(project).findInProject(DataManager.getInstance().getDataContext(this), model)
    }

    override fun dispose() = Unit

    private class Renderer : ColoredListCellRenderer<ReqRow>() {
        override fun customizeCellRenderer(list: JList<out ReqRow>, value: ReqRow?, index: Int, selected: Boolean, focus: Boolean) {
            when (value) {
                is ReqRow.Header -> {
                    border = JBUI.Borders.empty(if (index == 0) 4 else 10, 8, 2, 8)
                    append(value.title.uppercase(), SimpleTextAttributes.GRAYED_SMALL_ATTRIBUTES)
                }
                is ReqRow.Item -> {
                    val r = value.requirement
                    border = JBUI.Borders.empty(3, 16, 3, 8)
                    icon = Kind.of(r).icon
                    append(r.id, SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES)
                    append("  " + r.title)
                    r.change?.let { append("  · $it", SimpleTextAttributes.GRAYED_ATTRIBUTES) }
                }
                null -> Unit
            }
            iconTextGap = JBUI.scale(6)
        }
    }
}

/** A tinted card with a bold title, a message and the CLI's fix. */
fun banner(color: java.awt.Color, title: String, message: String, fix: String?): JComponent = Card(color).apply {
    add(
        panel {
            row { label(title).applyToComponent { font = JBFont.label().asBold(); foreground = color } }
            row { text(rich(message), MAX_LINE_LENGTH_WORD_WRAP) }
            fix?.let { row { comment(rich(it), MAX_LINE_LENGTH_WORD_WRAP) } }
        }.apply { isOpaque = false },
        BorderLayout.CENTER,
    )
}

package com.rsaglobaltech.specgate.ui

import com.intellij.icons.AllIcons
import com.intellij.notification.NotificationType
import com.intellij.openapi.Disposable
import com.intellij.openapi.actionSystem.ActionManager
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.DefaultActionGroup
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.project.DumbAwareAction
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.Messages
import com.intellij.openapi.ui.SimpleToolWindowPanel
import com.intellij.ui.ColoredListCellRenderer
import com.intellij.ui.SimpleTextAttributes
import com.intellij.ui.components.JBLabel
import com.intellij.ui.components.JBList
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.MAX_LINE_LENGTH_WORD_WRAP
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.TopGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.UIUtil
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.git.Branches
import com.rsaglobaltech.specgate.git.HarnessBranch
import com.rsaglobaltech.specgate.git.HarnessGit
import com.rsaglobaltech.specgate.git.Verdict
import java.awt.BasicStroke
import java.awt.BorderLayout
import java.awt.Color
import java.awt.Dimension
import java.awt.Graphics
import java.awt.Graphics2D
import java.awt.RenderingHints
import javax.swing.BoxLayout
import javax.swing.DefaultListModel
import javax.swing.JComponent
import javax.swing.JList
import javax.swing.JPanel
import javax.swing.ListSelectionModel

/**
 * The harness's branches: each requirement's `harness/REQ-NNN`, what it
 * changed, and merging it into the current branch with the IDE's own merge.
 * The next step after a merge is the requirement's Apply; a branch goes once
 * the requirement is delivered. Nothing here merges, resets or deletes without
 * the person's click, and Undo Merge asks first.
 */
class BranchesPanel(
    private val project: Project,
    private val git: HarnessGit,
    private val onTitle: (String) -> Unit,
) : SimpleToolWindowPanel(true, true), Disposable {
    private val store = ProjectStore.of(project)
    private val commands = Commands(project)
    private val model = DefaultListModel<HarnessBranch>()
    internal val list = JBList(model)
    private val detail = WidthTracking()
    private val header = JPanel(BorderLayout()).apply { border = JBUI.Borders.empty(10, 12, 8, 12) }

    private var last: Outcome<Branches>? = null
    private var loading = false
    private var again = false
    private var wanted: String? = null

    /** The commit HEAD was at before this session merged a branch: what Undo Merge goes back to. */
    private val before = mutableMapOf<String, String>()
    private val applyFailed = mutableMapOf<String, Outcome.Failed>()
    private var busy: String? = null

    init {
        list.selectionMode = ListSelectionModel.SINGLE_SELECTION
        list.cellRenderer = Renderer()
        list.addListSelectionListener { if (!it.valueIsAdjusting) show(list.selectedValue) }
        list.emptyText.text = "Loading the branches…"
        setContent(JPanel(BorderLayout()).apply {
            add(header, BorderLayout.NORTH)
            add(splitView(list, detail, "Specgate.branches.split", 0.32f), BorderLayout.CENTER)
        })
        toolbar = ActionManager.getInstance()
            .createActionToolbar("SpecgateBranches", DefaultActionGroup(RefreshAction(::reload), LogAction()), true)
            .also { it.targetComponent = this }
            .component
        git.onChange(this) { reload() }
        project.messageBus.connect(this).subscribe(ProjectStore.TOPIC, object : ProjectStore.Listener {
            // Files changed on disk, a requirement delivered: git may have moved
            // outside the IDE too (a reset, a commit in a terminal), which the
            // repository's own event reports only once the IDE looks again.
            override fun changed() = reload()
        })
        // And whenever the tab comes into view.
        addHierarchyListener { e ->
            if (e.changeFlags and java.awt.event.HierarchyEvent.SHOWING_CHANGED.toLong() != 0L && isShowing) reload()
        }
        reload()
    }

    /** From the Harness tab: the run's branch. */
    fun select(branch: String) {
        wanted = branch
        (0 until model.size()).firstOrNull { model[it].name == branch }?.let { list.selectedIndex = it; wanted = null }
        reload()
    }

    fun reload() {
        if (loading) {
            again = true
            return
        }
        loading = true
        list.setPaintBusy(true)
        ApplicationManager.getApplication().executeOnPooledThread {
            val o = git.branches()
            ApplicationManager.getApplication().invokeLater({
                loading = false
                list.setPaintBusy(false)
                fill(o)
                if (again) {
                    again = false
                    reload()
                }
            }, project.disposed)
        }
    }

    /** Internal for the snapshot test. */
    internal fun fill(o: Outcome<Branches>) {
        last = o
        val b = (o as? Outcome.Ok)?.value
        val selected = wanted ?: list.selectedValue?.name
        val waiting = b?.list?.count { !it.merged } ?: 0
        onTitle(if (waiting == 0) "Branches" else "Branches ($waiting)")
        header.removeAll()
        header.add(summary(o), BorderLayout.CENTER)
        header.revalidate()
        header.repaint()
        model.clear()
        // To merge first, then the failed ones, then those already merged.
        b?.list?.sortedWith(compareBy({ rank(it) }, { it.requirement }))?.forEach(model::addElement)
        if (model.isEmpty) {
            list.emptyText.clear()
            when (o) {
                is Outcome.Failed -> list.emptyText.appendLine(o.message)
                else -> {
                    list.emptyText.appendLine("No harness branch yet.")
                    list.emptyText.appendLine("Implement a requirement in the Harness tab;")
                    list.emptyText.appendLine("its work lands on a branch here.")
                }
            }
            show(null)
            return
        }
        val match = (0 until model.size()).firstOrNull { model[it].name == selected }
        if (match != null) wanted = null
        list.selectedIndex = match ?: 0
        show(list.selectedValue)
    }

    private fun rank(b: HarnessBranch) = when {
        b.merged -> 2
        b.verdict == Verdict.FAILED -> 1
        else -> 0
    }

    private fun summary(o: Outcome<Branches>): JComponent = panel {
        when (o) {
            is Outcome.Failed -> row { text("<b>${escape(o.message)}</b>", MAX_LINE_LENGTH_WORD_WRAP) }
            is Outcome.Ok -> {
                val b = o.value
                val toMerge = b.list.count { !it.merged && it.verdict != Verdict.FAILED }
                row {
                    label(
                        when (toMerge) {
                            0 -> "Nothing to merge"
                            1 -> "1 branch to merge"
                            else -> "$toMerge branches to merge"
                        },
                    ).applyToComponent { font = JBFont.h4().asBold() }.resizableColumn()
                    b.base?.let { base ->
                        icon(SpecgateIcons.Branch).gap(RightGap.SMALL)
                        label("into $base").applyToComponent { foreground = UIUtil.getContextHelpForeground() }
                    }
                }
                if (b.merging) {
                    row {
                        cell(
                            card(Palette.amber) {
                                row {
                                    icon(SpecgateIcons.Conflict).gap(RightGap.SMALL)
                                    label("Merge stopped on conflicts").applyToComponent { font = JBFont.label().asBold(); foreground = Palette.amber }
                                }
                                if (b.conflicts.isNotEmpty()) {
                                    row { comment(b.conflicts.joinToString("<br>") { escape(it) }, MAX_LINE_LENGTH_WORD_WRAP) }
                                }
                                row {
                                    button("Resolve…") { git.resolveConflicts(this@BranchesPanel) }.primary().gap(RightGap.SMALL)
                                    button("Abort Merge") { abortMerge() }
                                }
                                row { comment("Resolve keeps both sides' work in one commit; Abort puts the branch back as it was before the merge.", MAX_LINE_LENGTH_WORD_WRAP) }
                            },
                        ).align(AlignX.FILL)
                    }.topGap(TopGap.SMALL)
                }
            }
        }
    }.apply { isOpaque = false }

    private fun show(b: HarnessBranch?) {
        detail.set(if (b == null) panel { } else branchDetail(b))
    }

    private fun titleOf(req: String) = store.status?.requirements?.firstOrNull { it.id == req }?.title

    private fun delivered(req: String) = store.status?.requirements?.firstOrNull { it.id == req }?.let { Kind.of(it) == Kind.DONE } == true

    private fun branchDetail(b: HarnessBranch): JComponent {
        val base = (last as? Outcome.Ok)?.value?.base ?: "the current branch"
        val merging = (last as? Outcome.Ok)?.value?.merging == true
        return panel {
            title(b.requirement, b.name, iconOf(b))
            titleOf(b.requirement)?.let { t -> row { label(t) } }

            // What to do next: first, where it is seen without scrolling.
            row { cell(stateCard(b, base, merging)).align(AlignX.FILL) }.topGap(TopGap.SMALL)

            if (b.commits.isNotEmpty()) {
                group("Commits", indent = false) {
                    row { cell(CommitGraph(b, base)).align(AlignX.FILL) }
                }
            }
            if (b.files.isNotEmpty()) {
                group("Files · ${b.files.size}", indent = false) {
                    for (f in b.files) {
                        row {
                            link(shortPath(f.path)) { diff(b, f.path) }.resizableColumn()
                                .applyToComponent { toolTipText = "${f.path}: the diff from where ${b.name} left $base" }
                            if (f.added < 0) {
                                label("binary").applyToComponent { foreground = UIUtil.getContextHelpForeground() }
                            } else {
                                label("+${f.added}").applyToComponent { foreground = Palette.green; font = monoFont() }.gap(RightGap.SMALL)
                                label("−${f.removed}").applyToComponent { foreground = Palette.red; font = monoFont() }
                            }
                        }
                    }
                }
            }
            row {
                link("Show in Git Log") { git.showLog(b.name) }.gap(RightGap.COLUMNS)
                // A merged branch's card offers its delete once Apply has run.
                if (!merging && !b.merged) link("Delete Branch") { git.deleteBranch(b.name) }
            }.topGap(TopGap.SMALL)
        }
    }

    /** The card that says where the branch is and offers its next step. */
    private fun stateCard(b: HarnessBranch, base: String, merging: Boolean): JComponent {
        val req = b.requirement
        val failed = applyFailed[b.name]
        return when {
            b.merged && delivered(req) -> card(Palette.green) {
                headline(SpecgateIcons.ReqDone, "Merged and delivered", Palette.green)
                row {
                    comment(
                        "$req is in $base, and specgate counts it delivered: the harness marked it when its gate passed. " +
                            "Run Gate checks $base as a whole now that it is in.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                row {
                    button("Run Gate") { SpecgateWindow.runGate(project) }.applyToComponent { icon = SpecgateIcons.Run }.gap(RightGap.SMALL)
                    button("Delete Branch") { git.deleteBranch(b.name) }.gap(RightGap.SMALL)
                    before[b.name]?.let { to -> link("Undo Merge") { undo(b, to) } }
                }
            }
            b.merged && failed != null -> card(Palette.red) {
                headline(SpecgateIcons.GateFailed, "Merged, but Apply failed", Palette.red)
                row { text(rich(failed.message), MAX_LINE_LENGTH_WORD_WRAP) }
                failed.fix?.let { row { comment(rich(it), MAX_LINE_LENGTH_WORD_WRAP) } }
                row {
                    button(if (busy == b.name) "Applying…" else "Retry Apply") { apply(b) }
                        .applyToComponent { isEnabled = busy == null }.primary().gap(RightGap.SMALL)
                    before[b.name]?.let { to -> button("Undo Merge") { undo(b, to) } }
                }
                row { comment("Undo Merge puts $base back where it was before the merge; the branch keeps its work.", MAX_LINE_LENGTH_WORD_WRAP) }
            }
            b.merged -> card(Palette.green) {
                headline(SpecgateIcons.Merged, "Merged into $base", Palette.green)
                row { comment("Next: Apply runs the gate on $base and marks $req delivered.", MAX_LINE_LENGTH_WORD_WRAP) }
                row {
                    button(if (busy == b.name) "Applying…" else "Apply $req") { apply(b) }
                        .applyToComponent { isEnabled = busy == null; icon = SpecgateIcons.ReqApply }.primary().gap(RightGap.SMALL)
                    before[b.name]?.let { to -> button("Undo Merge") { undo(b, to) } }
                }
            }
            b.verdict == Verdict.FAILED -> card(Palette.red) {
                headline(SpecgateIcons.GateFailed, "Failed the gate: do not merge as is", Palette.red)
                row {
                    comment(
                        "The harness kept its last attempt here, to read or to build on. Retry runs the agent again from $base.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                row {
                    button("Retry in Harness") { SpecgateWindow.implement(project, req) }.primary().gap(RightGap.SMALL)
                    button("Review Changes") { git.compare(b.name) }
                }
            }
            else -> {
                val unverified = b.verdict == Verdict.UNVERIFIED
                val color = if (unverified) Palette.amber else Palette.brand
                card(color) {
                    headline(
                        if (unverified) SpecgateIcons.ReqWaiting else SpecgateIcons.GatePassed,
                        if (unverified) "No gate ran on it" else "Passed the gate · ready to merge",
                        color,
                    )
                    row {
                        comment(
                            "${b.commits.size} commit${if (b.commits.size == 1) "" else "s"} and ${b.files.size} file${if (b.files.size == 1) "" else "s"} " +
                                "that $base does not have. Merge uses the IDE's merge: it asks about local changes and opens its resolver on a conflict.",
                            MAX_LINE_LENGTH_WORD_WRAP,
                        )
                    }
                    row {
                        button("Merge into $base") { merge(b) }
                            .applyToComponent { isEnabled = !merging && busy == null; icon = SpecgateIcons.Merged }.primary().gap(RightGap.SMALL)
                        button("Review Changes") { git.compare(b.name) }
                    }
                }
            }
        }
    }

    private fun com.intellij.ui.dsl.builder.Panel.headline(icon: javax.swing.Icon, text: String, color: Color) {
        row {
            icon(icon).gap(RightGap.SMALL)
            label(text).applyToComponent { font = JBFont.label().asBold(); foreground = color }
        }
    }

    private fun merge(b: HarnessBranch) {
        busy = b.name
        show(b)
        ApplicationManager.getApplication().executeOnPooledThread {
            val head = git.head()
            ApplicationManager.getApplication().invokeLater({
                busy = null
                if (head != null) before[b.name] = head
                applyFailed.remove(b.name)
                git.merge(b.name)
                show(list.selectedValue)
            }, project.disposed)
        }
    }

    private fun apply(b: HarnessBranch) {
        busy = b.name
        show(b)
        commands.run(
            "Applying ${b.requirement}",
            { it.apply(b.requirement) },
            cancellable = true,
            failed = { f ->
                busy = null
                applyFailed[b.name] = f
                if (list.selectedValue?.name == b.name) show(list.selectedValue)
            },
        ) { a ->
            busy = null
            applyFailed.remove(b.name)
            commands.notify("<b>${a.id}</b> delivered: ${a.status}. Its branch ${b.name} can go.")
            reload()
        }
    }

    private fun undo(b: HarnessBranch, to: String) {
        val base = (last as? Outcome.Ok)?.value?.base ?: "the current branch"
        val ok = Messages.showYesNoDialog(
            project,
            "Put $base back at ${to.take(7)}, where it was before merging ${b.name}?\n\n" +
                "The branch keeps its work. Local changes stay; git refuses if one is in the way.",
            "Undo Merge",
            "Undo Merge",
            "Cancel",
            Messages.getWarningIcon(),
        ) == Messages.YES
        if (!ok) return
        background("Undoing the merge", { git.undoMerge(to) }) {
            before.remove(b.name)
            applyFailed.remove(b.name)
            commands.notify("$base is back at ${to.take(7)}. ${b.name} still has its work.")
            store.reload()
        }
    }

    private fun abortMerge() = background("Aborting the merge", { git.abortMerge() }) {
        before.clear()
        commands.notify("Merge aborted: the branch is as it was before it.")
    }

    private fun diff(b: HarnessBranch, path: String) {
        ApplicationManager.getApplication().executeOnPooledThread { git.showFileDiff(b.name, path) }
    }

    /** A git step off the EDT; a failure is a notification with git's own words. */
    private fun background(what: String, work: () -> Outcome<Unit>, done: () -> Unit) {
        ApplicationManager.getApplication().executeOnPooledThread {
            val o = work()
            ApplicationManager.getApplication().invokeLater({
                when (o) {
                    is Outcome.Ok -> done()
                    is Outcome.Failed -> commands.notify("$what failed: ${escape(o.message)}", NotificationType.ERROR)
                }
                reload()
            }, project.disposed)
        }
    }

    private fun iconOf(b: HarnessBranch) = when {
        b.merged -> SpecgateIcons.Merged
        b.verdict == Verdict.FAILED -> SpecgateIcons.GateFailed
        b.verdict == Verdict.UNVERIFIED -> SpecgateIcons.ReqWaiting
        else -> SpecgateIcons.Branch
    }

    override fun dispose() = Unit

    private inner class Renderer : ColoredListCellRenderer<HarnessBranch>() {
        override fun customizeCellRenderer(list: JList<out HarnessBranch>, value: HarnessBranch?, index: Int, selected: Boolean, focus: Boolean) {
            if (value == null) return
            ipad = JBUI.insets(4, 10, 4, 8)
            icon = iconOf(value)
            append(value.requirement, SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES)
            titleOf(value.requirement)?.let { append("  $it") }
            append(
                when {
                    value.merged -> "  merged"
                    value.verdict == Verdict.FAILED -> "  failed the gate"
                    else -> "  ↑${value.commits.size} · ${value.files.size} file${if (value.files.size == 1) "" else "s"}"
                },
                if (value.merged) SimpleTextAttributes(SimpleTextAttributes.STYLE_PLAIN, Palette.green)
                else SimpleTextAttributes.GRAYED_ATTRIBUTES,
            )
        }
    }

    private inner class LogAction : DumbAwareAction("Show in Git Log", "The harness branches in the Git log graph", AllIcons.Vcs.Branch) {
        override fun actionPerformed(e: AnActionEvent) {
            list.selectedValue?.let { git.showLog(it.name) }
        }

        override fun update(e: AnActionEvent) {
            e.presentation.isEnabled = list.selectedValue != null
        }

        override fun getActionUpdateThread() = ActionUpdateThread.EDT
    }
}

/** A long path cut in its middle, keeping the folder it starts in and the file's name. */
fun shortPath(path: String, max: Int = 44): String {
    if (path.length <= max) return path
    val name = path.substringAfterLast('/')
    val head = path.substringBefore('/') + "/"
    // A name too long by itself keeps its start and its end: REQ-003-2026-1…attempt-1-agent.md.
    if (name.length + head.length + 1 >= max) return name.take(14) + "…" + name.takeLast(max - 15)
    return head + "…/" + name
}

/**
 * The branch's commits over the commit it left the current branch at: a line
 * of dots, newest on top, the way the Git log draws one branch.
 */
class CommitGraph(b: HarnessBranch, base: String) : JPanel() {
    init {
        layout = BoxLayout(this, BoxLayout.Y_AXIS)
        isOpaque = false
        val color = when {
            b.merged -> Palette.green
            b.verdict == Verdict.FAILED -> Palette.red
            else -> Palette.brand
        }
        b.commits.forEachIndexed { i, c ->
            add(line(Rail(color, top = i > 0, bottom = true, hollow = false), c.hash.take(7), c.subject, GatePanel.ago(java.time.Instant.ofEpochSecond(c.time).toString())).apply {
                toolTipText = "${c.subject} — ${c.author}"
            })
        }
        add(line(Rail(Palette.grey, top = true, bottom = false, hollow = true), "", base, "where it left"))
    }

    // As narrow as it may be: the subject truncates instead of widening the side window.
    override fun getPreferredSize(): Dimension = Dimension(JBUI.scale(120), super.getPreferredSize().height)
    override fun getMinimumSize(): Dimension = getPreferredSize()

    private fun line(rail: Rail, hash: String, text: String, aside: String) = JPanel(BorderLayout()).apply {
        isOpaque = false
        alignmentX = LEFT_ALIGNMENT
        add(rail, BorderLayout.WEST)
        add(JPanel(BorderLayout()).apply {
            isOpaque = false
            add(JBLabel(hash).apply { font = monoFont(); foreground = UIUtil.getContextHelpForeground(); border = JBUI.Borders.emptyRight(if (hash.isEmpty()) 0 else 8) }, BorderLayout.WEST)
            add(JBLabel(text).apply { toolTipText = text }, BorderLayout.CENTER)
        }, BorderLayout.CENTER)
        add(JBLabel(aside).apply { foreground = UIUtil.getContextHelpForeground(); font = JBFont.small(); border = JBUI.Borders.emptyLeft(8) }, BorderLayout.EAST)
        maximumSize = Dimension(Int.MAX_VALUE, JBUI.scale(26))
    }

    /** One row's piece of the line, with its commit's dot. */
    private class Rail(val color: Color, val top: Boolean, val bottom: Boolean, val hollow: Boolean) : JComponent() {
        override fun getPreferredSize() = Dimension(JBUI.scale(22), JBUI.scale(26))

        override fun paintComponent(g: Graphics) {
            val g2 = g.create() as Graphics2D
            try {
                g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON)
                val x = JBUI.scale(9).toFloat()
                val cy = height / 2f
                val r = JBUI.scale(4).toFloat()
                g2.color = color
                g2.stroke = BasicStroke(JBUI.scale(2).toFloat())
                if (top) g2.drawLine(x.toInt(), 0, x.toInt(), (cy - r).toInt())
                if (bottom) g2.drawLine(x.toInt(), (cy + r).toInt(), x.toInt(), height)
                val dot = java.awt.geom.Ellipse2D.Float(x - r, cy - r, 2 * r, 2 * r)
                if (hollow) g2.draw(dot) else g2.fill(dot)
            } finally {
                g2.dispose()
            }
        }
    }
}

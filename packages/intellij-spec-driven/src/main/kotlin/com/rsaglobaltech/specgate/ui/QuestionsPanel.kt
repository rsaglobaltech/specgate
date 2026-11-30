package com.rsaglobaltech.specgate.ui

import com.intellij.icons.AllIcons
import com.intellij.openapi.Disposable
import com.intellij.openapi.actionSystem.ActionGroup
import com.intellij.openapi.actionSystem.ActionManager
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.actionSystem.AnAction
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.DefaultActionGroup
import com.intellij.openapi.actionSystem.ToggleAction
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.SimpleToolWindowPanel
import com.intellij.ui.ColoredListCellRenderer
import com.intellij.ui.SimpleTextAttributes
import com.intellij.ui.components.JBList
import com.intellij.ui.components.JBTextArea
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.MAX_LINE_LENGTH_WORD_WRAP
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.TopGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.StatusText
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.Question
import com.rsaglobaltech.specgate.cli.Questions
import com.rsaglobaltech.specgate.cli.SpecgateCli
import com.rsaglobaltech.specgate.cli.WaitingRequirement
import javax.swing.DefaultListModel
import javax.swing.JComponent
import javax.swing.JList
import javax.swing.ListSelectionModel

/**
 * What waits for an answer, from `specgate questions --json`: the questions
 * to answer, the answers to review once the spec says them, and the
 * requirements in Needs Clarification that no question names. Every button
 * runs one CLI command; the Markdown changes on disk and the list reloads.
 */
class QuestionsPanel(
    private val project: Project,
    private val onTitle: (String) -> Unit,
) : SimpleToolWindowPanel(true, true), Disposable {
    private val store = ProjectStore.of(project)
    private val commands = Commands(project)
    private val actions = QuestionActions(project)
    private val model = DefaultListModel<Row>()
    internal val list = JBList(model)
    private val detail = WidthTracking()

    /** The change the list shows, or null for all of them. */
    private var change: String? = null
    private var changes: List<String> = emptyList()

    /** An item asked for (from the gutter) before the list had it. */
    private var wanted: String? = null

    init {
        list.selectionMode = ListSelectionModel.SINGLE_SELECTION
        list.cellRenderer = Renderer()
        list.addListSelectionListener { if (!it.valueIsAdjusting) show(list.selectedValue) }
        setContent(splitView(list, detail, "Specgate.questions.split", 0.4f))
        toolbar = ActionManager.getInstance()
            .createActionToolbar(
                "SpecgateQuestions",
                DefaultActionGroup(RefreshAction(store::reload), ChangeFilter(), SettingsAction(project)),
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
        when (val outcome = store.last?.questions) {
            is Outcome.Ok -> fill(outcome.value)
            is Outcome.Failed -> showEmpty(outcome.message, outcome.fix)
            null -> Unit
        }
    }

    /** Selects an item by its key, showing every change if the filter hides it. */
    fun select(key: String) {
        val index = (0 until model.size()).firstOrNull { model[it].key == key }
        if (index != null) {
            list.selectedIndex = index
            list.ensureIndexIsVisible(index)
            return
        }
        wanted = key
        if (change != null) {
            change = null
            render()
        }
    }

    /** Selects the open question that blocks this requirement, if one does. */
    fun selectBlocking(requirement: String): Boolean {
        val q = store.questions?.open?.firstOrNull { requirement in it.blocks } ?: return false
        select(Row.Open(q).key)
        return true
    }

    /** Internal for the snapshot test, which paints the panel without a CLI. */
    internal fun fill(q: Questions) {
        val selected = wanted ?: list.selectedValue?.key
        changes = Rows.changes(q)
        if (change !in changes) change = null
        val shown = Rows.only(q, change)
        model.clear()
        Rows.of(shown).forEach(model::addElement)
        onTitle(Rows.title(q))
        if (shown.isEmpty) {
            list.emptyText.text = "Nothing waits for an answer."
            show(null)
            return
        }
        val match = (0 until model.size()).firstOrNull { model[it].key == selected }
        if (match != null) wanted = null
        val index = match ?: (0 until model.size()).first { model[it] !is Row.Header }
        list.selectedIndex = index
        list.ensureIndexIsVisible(index)
    }

    private fun showEmpty(message: String, fix: String?) {
        model.clear()
        onTitle(Rows.title(null))
        list.emptyText.clear()
        list.emptyText.appendLine(message)
        fix?.let { list.emptyText.appendLine(it, StatusText.DEFAULT_ATTRIBUTES, null) }
        show(null)
    }

    private fun show(row: Row?) {
        detail.set(
            when (row) {
                is Row.Open -> openDetail(row.question)
                is Row.Answered -> answeredDetail(row.question)
                is Row.Waiting -> waitingDetail(row.requirement)
                else -> panel { } // the list is empty and says why
            },
        )
    }

    // ── The three kinds of item ──────────────────────────────────────────────

    private fun openDetail(q: Question): JComponent {
        val answer = textArea()
        return panel {
            title(q.id, "${Rows.where(q)} · ${blocks(q)}", SpecgateIcons.Question)
            row { text(escape(q.text), MAX_LINE_LENGTH_WORD_WRAP) }
            if (q.options.isNotEmpty()) {
                row("Options seen:") {
                    q.options.forEach { option ->
                        link(option) {
                            answer.text = option
                            answer.requestFocusInWindow()
                        }
                    }
                }
            }
            row { label("Your answer") }.topGap(TopGap.SMALL)
            row { scrollCell(answer).align(AlignX.FILL) }
            row {
                button("Answer") { actions.answer(q, answer.text) }.primary().gap(RightGap.COLUMNS)
                link("Open questions.md") { commands.open(q.file, q.line) }
            }
        }
    }

    private fun answeredDetail(q: Question): JComponent {
        val assumptions = Rows.assumptionsFile(q)
        val revise = if (q.blocks.isEmpty()) "Make the spec say it" else "Revise ${q.blocks.joinToString(", ")} so the spec says it"
        return panel {
            title(q.id, "${Rows.where(q)} · ${blocks(q)}", SpecgateIcons.Review)
            row { text(escape(q.text), MAX_LINE_LENGTH_WORD_WRAP) }
            group("Answer", indent = false) {
                row { text(escape(q.answer ?: ""), MAX_LINE_LENGTH_WORD_WRAP) }
                row { comment("It is an assumption to review in assumptions.md. $revise, then mark it reviewed.", MAX_LINE_LENGTH_WORD_WRAP) }
            }
            row {
                button("Mark Reviewed") { actions.reviewed(q) }.primary().gap(RightGap.COLUMNS)
                link("questions.md") { commands.open(q.file, q.line) }
                link("assumptions.md") { commands.open(assumptions, null) }
            }
        }
    }

    private fun waitingDetail(r: WaitingRequirement): JComponent {
        val question = textArea()
        return panel {
            title(r.requirement, "Needs Clarification", SpecgateIcons.Ask)
            row { text(escape(r.title), MAX_LINE_LENGTH_WORD_WRAP) }
            row { comment("No question names it. Ask what is missing:", MAX_LINE_LENGTH_WORD_WRAP) }
            row { scrollCell(question).align(AlignX.FILL) }
            row {
                button("Ask") {
                    val text = question.text.trim()
                    if (text.isEmpty()) return@button
                    commands.run("Asking about ${r.requirement}", { it.ask(r.requirement, text) }) { a ->
                        commands.notify("${a.question} added to ${a.file ?: "questions.md"}: ${r.requirement} waits for its answer.")
                    }
                }.primary()
            }
        }
    }

    private fun blocks(q: Question) = if (q.blocks.isEmpty()) "blocks nothing" else "blocks ${q.blocks.joinToString(", ")}"

    private fun textArea() = JBTextArea(4, 0).apply {
        lineWrap = true
        wrapStyleWord = true
    }

    override fun dispose() = Unit

    // ── List and toolbar ─────────────────────────────────────────────────────

    /** One line per item. The border is set on every row: the renderer is reused. */
    private class Renderer : ColoredListCellRenderer<Row>() {
        override fun customizeCellRenderer(list: JList<out Row>, value: Row?, index: Int, selected: Boolean, focus: Boolean) {
            when (value) {
                is Row.Header -> {
                    border = JBUI.Borders.empty(if (index == 0) 4 else 10, 8, 2, 8)
                    append(value.title.uppercase(), SimpleTextAttributes.GRAYED_SMALL_ATTRIBUTES)
                }
                is Row.Open -> {
                    border = ITEM
                    icon = SpecgateIcons.Question
                    append(value.question.id, SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES)
                    append("  " + value.question.text)
                }
                is Row.Answered -> {
                    border = ITEM
                    icon = SpecgateIcons.Review
                    append(value.question.id, SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES)
                    append("  " + value.question.text)
                    append("  → " + (value.question.answer ?: ""), SimpleTextAttributes.GRAYED_ATTRIBUTES)
                }
                is Row.Waiting -> {
                    border = ITEM
                    icon = SpecgateIcons.Ask
                    append(value.requirement.requirement, SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES)
                    append("  " + value.requirement.title)
                }
                null -> Unit
            }
            iconTextGap = JBUI.scale(6)
        }

        companion object {
            private val ITEM = JBUI.Borders.empty(3, 16, 3, 8)
        }
    }

    /** Shows one change's questions; there only when more than one change has some. */
    private inner class ChangeFilter : ActionGroup("Change", "Show one change's questions", AllIcons.General.Filter), DumbAware {
        init {
            isPopup = true
        }

        override fun getChildren(e: AnActionEvent?): Array<AnAction> =
            (listOf<String?>(null) + changes).map { c -> Pick(c) }.toTypedArray()

        override fun update(e: AnActionEvent) {
            e.presentation.isVisible = changes.size > 1
            e.presentation.text = change?.let(::label) ?: "All changes"
        }

        override fun getActionUpdateThread() = ActionUpdateThread.EDT
    }

    private inner class Pick(private val c: String?) : ToggleAction(c?.let(::label) ?: "All changes"), DumbAware {
        override fun isSelected(e: AnActionEvent) = change == c
        override fun setSelected(e: AnActionEvent, state: Boolean) {
            change = c
            render()
        }
        override fun getActionUpdateThread() = ActionUpdateThread.EDT
    }

    private companion object {
        fun label(c: String) = if (c == SpecgateCli.PROJECT) "Project questions" else c
    }
}

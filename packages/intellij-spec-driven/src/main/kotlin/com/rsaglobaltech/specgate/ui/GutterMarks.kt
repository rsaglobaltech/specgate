package com.rsaglobaltech.specgate.ui

import com.intellij.codeInsight.intention.IntentionAction
import com.intellij.openapi.actionSystem.ActionGroup
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.actionSystem.AnAction
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.DefaultActionGroup
import com.intellij.openapi.editor.Editor
import com.intellij.openapi.editor.EditorFactory
import com.intellij.openapi.editor.event.EditorFactoryEvent
import com.intellij.openapi.editor.event.EditorFactoryListener
import com.intellij.openapi.editor.markup.GutterIconRenderer
import com.intellij.openapi.editor.markup.HighlighterLayer
import com.intellij.openapi.editor.markup.RangeHighlighter
import com.intellij.openapi.fileEditor.FileDocumentManager
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.project.Project
import com.intellij.openapi.util.Key
import com.intellij.openapi.util.io.FileUtil
import com.intellij.psi.PsiFile
import com.rsaglobaltech.specgate.cli.Question
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import javax.swing.Icon

/**
 * Answering where the question is written. In an open `questions.md`, an icon
 * beside each question: open ones to answer, answered ones to review; in
 * `assumptions.md`, beside each assumption an answer left to review. A click,
 * or Alt+Enter on the row, opens the question's form right there
 * ([InlineAnswer]). The rows come from the CLI's `file` and `line`, and an
 * assumption's from its question's id, which the CLI writes in its Why; the
 * plugin does not read the tables.
 *
 * Markup on the editor rather than a line-marker provider: it needs no
 * Markdown plugin, which a user can disable.
 */
object GutterMarks {
    private val KEY = Key.create<List<RangeHighlighter>>("specgate.gutter")
    const val QUESTIONS = "questions.md"
    const val ASSUMPTIONS = "assumptions.md"

    fun refreshAll(project: Project) {
        EditorFactory.getInstance().allEditors.filter { it.project == project }.forEach(::mark)
    }

    /** Each question this editor's file holds, at its line (0-based). */
    fun rows(project: Project, editor: Editor): List<Pair<Row, Int>> {
        if (project.isDisposed) return emptyList()
        val file = FileDocumentManager.getInstance().getFile(editor.document) ?: return emptyList()
        if (file.name != QUESTIONS && file.name != ASSUMPTIONS) return emptyList()
        val root = SpecgateSettings.of(project).projectRoot ?: return emptyList()
        val relative = FileUtil.getRelativePath(root.path, file.path, '/') ?: return emptyList()
        val questions = ProjectStore.of(project).questions ?: return emptyList()
        val document = editor.document
        val lines = (0 until document.lineCount).map {
            document.charsSequence.subSequence(document.getLineStartOffset(it), document.getLineEndOffset(it))
        }
        return rowsIn(questions, relative, lines)
    }

    /** Pure: the questions a file at `relative` holds, and their lines (0-based) in `lines`. */
    fun rowsIn(questions: com.rsaglobaltech.specgate.cli.Questions, relative: String, lines: List<CharSequence>): List<Pair<Row, Int>> =
        if (relative.substringAfterLast('/') == QUESTIONS) {
            Rows.inFile(questions, relative).mapNotNull { row ->
                val q = questionOf(row) ?: return@mapNotNull null
                // The CLI read the file on disk; an unsaved edit may have moved the row.
                Rows.lineOf(lines, q.id, q.line)?.let { row to it }
            }
        } else {
            // An answer's assumption names its question in its Why; once reviewed it is decided,
            // and the question is no longer among the answered.
            questions.answered.filter { Rows.assumptionsFile(it) == relative }.mapNotNull { q ->
                Rows.lineOf(lines, q.id, null)?.let { Row.Answered(q) to it }
            }
        }

    fun mark(editor: Editor) {
        editor.getUserData(KEY)?.forEach { it.dispose() }
        editor.putUserData(KEY, null)
        val project = editor.project ?: return
        val added = rows(project, editor).map { (row, line) ->
            editor.markupModel.addLineHighlighter(line, HighlighterLayer.LAST, null).apply {
                gutterIconRenderer = Mark(row, line, editor)
            }
        }
        if (added.isNotEmpty()) editor.putUserData(KEY, added)
    }

    private fun questionOf(row: Row): Question? = when (row) {
        is Row.Open -> row.question
        is Row.Answered -> row.question
        else -> null
    }

    private class Mark(private val row: Row, private val line: Int, private val editor: Editor) : GutterIconRenderer(), DumbAware {
        private val open = row is Row.Open
        private val id = questionOf(row)?.id ?: ""

        override fun getIcon(): Icon = if (open) SpecgateIcons.Question else SpecgateIcons.Review
        override fun getTooltipText() =
            if (open) "Answer $id here (Alt+Enter on the row)" else "Review $id's answer here (Alt+Enter on the row)"
        override fun isNavigateAction() = true
        override fun getClickAction(): AnAction = object : AnAction(), DumbAware {
            override fun actionPerformed(e: AnActionEvent) {
                e.project?.let { InlineAnswer.show(it, editor, row, line) }
            }
            override fun getActionUpdateThread() = ActionUpdateThread.EDT
        }
        override fun getPopupMenuActions(): ActionGroup = DefaultActionGroup(
            object : AnAction("Open $id in the Specgate Window"), DumbAware {
                override fun actionPerformed(e: AnActionEvent) {
                    e.project?.let { SpecgateWindow.select(it, row.key) }
                }
                override fun getActionUpdateThread() = ActionUpdateThread.EDT
            },
        )

        override fun equals(other: Any?) = other is Mark && other.row.key == row.key && other.line == line
        override fun hashCode() = row.key.hashCode() * 31 + line
    }

    /** Marks a `questions.md` or an `assumptions.md` when it opens. */
    class OnOpen : EditorFactoryListener {
        override fun editorCreated(event: EditorFactoryEvent) = mark(event.editor)
    }

    /** Alt+Enter on a question's row, or on its assumption's: the same form as the icon. */
    class Intention : IntentionAction, DumbAware {
        override fun getText() = "Answer or review with specgate"
        override fun getFamilyName() = "Specgate"
        override fun startInWriteAction() = false

        private fun at(project: Project, editor: Editor?): Pair<Row, Int>? {
            if (editor == null) return null
            val line = editor.caretModel.logicalPosition.line
            return rows(project, editor).firstOrNull { it.second == line }
        }

        override fun isAvailable(project: Project, editor: Editor?, file: PsiFile?): Boolean = at(project, editor) != null

        override fun invoke(project: Project, editor: Editor?, file: PsiFile?) {
            val (row, line) = at(project, editor) ?: return
            InlineAnswer.show(project, editor!!, row, line)
        }
    }
}

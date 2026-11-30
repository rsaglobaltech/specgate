package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.editor.Editor
import com.intellij.openapi.editor.LogicalPosition
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.popup.JBPopup
import com.intellij.openapi.ui.popup.JBPopupFactory
import com.intellij.ui.awt.RelativePoint
import com.intellij.ui.components.JBTextField
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.TopGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBUI
import com.rsaglobaltech.specgate.cli.Question
import java.awt.Point
import java.awt.event.KeyAdapter
import java.awt.event.KeyEvent
import javax.swing.JComponent

/**
 * The question's form where its row is, in `questions.md` or `assumptions.md`:
 * to answer an open one (`specgate answer`), or to mark an answer reviewed
 * (`answer --reviewed`). The CLI writes the file; the editor shows what it wrote.
 */
object InlineAnswer {
    /** Opens under the line, by the question's row. */
    fun show(project: Project, editor: Editor, row: Row, line: Int) {
        val popup = popup(project, row) ?: return
        val y = editor.logicalPositionToXY(LogicalPosition(line + 1, 0)).y
        val x = editor.logicalPositionToXY(LogicalPosition(line, 0)).x
        popup.show(RelativePoint(editor.contentComponent, Point(x, y)))
    }

    /** Internal for the snapshot test: the popup's content, without a popup. */
    internal fun content(project: Project, row: Row, close: () -> Unit): JComponent? = when (row) {
        is Row.Open -> openForm(project, row.question, close)
        is Row.Answered -> answeredForm(project, row.question, close)
        else -> null
    }

    private fun popup(project: Project, row: Row): JBPopup? {
        var popup: JBPopup? = null
        val content = content(project, row) { popup?.cancel() } ?: return null
        popup = JBPopupFactory.getInstance()
            .createComponentPopupBuilder(content, focusOf(content))
            .setRequestFocus(true)
            .setFocusable(true)
            .setMovable(true)
            .setResizable(true)
            .setCancelOnClickOutside(true)
            .setCancelKeyEnabled(true)
            .createPopup()
        return popup
    }

    private fun focusOf(c: JComponent): JComponent? {
        var found: JComponent? = null
        fun walk(x: java.awt.Component) {
            if (found != null) return
            if (x is JBTextField) found = x
            if (x is java.awt.Container) x.components.forEach(::walk)
        }
        walk(c)
        return found
    }

    private fun openForm(project: Project, q: Question, close: () -> Unit): JComponent {
        val field = JBTextField().apply {
            emptyText.text = "Your answer, then Enter"
            columns = 36
        }
        val submit = {
            if (field.text.isNotBlank()) {
                QuestionActions(project).answer(q, field.text)
                close()
            }
        }
        field.addKeyListener(object : KeyAdapter() {
            override fun keyPressed(e: KeyEvent) {
                if (e.keyCode == KeyEvent.VK_ENTER) submit()
            }
        })
        return panel {
            title(q.id, blocks(q), SpecgateIcons.Question)
            row { text(escape(q.text), maxLineLength = 60) }
            if (q.options.isNotEmpty()) {
                row("Options seen:") {
                    q.options.forEach { option ->
                        link(option) {
                            field.text = option
                            field.requestFocusInWindow()
                        }.gap(RightGap.SMALL)
                    }
                }
            }
            row { cell(field).align(AlignX.FILL) }.topGap(TopGap.SMALL)
            row {
                button("Answer") { submit() }.primary().gap(RightGap.SMALL)
                link("Open in Specgate") {
                    close()
                    SpecgateWindow.select(project, Row.Open(q).key)
                }
            }
            row {
                comment(
                    "specgate answer writes it into this row and adds it to assumptions.md, to review once the spec says it.",
                    maxLineLength = 60,
                )
            }
        }.apply { border = JBUI.Borders.empty(10, 12) }
    }

    private fun answeredForm(project: Project, q: Question, close: () -> Unit): JComponent {
        val revise = if (q.blocks.isEmpty()) "Make the spec say it" else "Revise ${q.blocks.joinToString(", ")} so the spec says it"
        return panel {
            title(q.id, "answered · ${blocks(q)}", SpecgateIcons.Review)
            row { text(escape(q.text), maxLineLength = 60) }
            row { text("<b>${escape(q.answer ?: "")}</b>", maxLineLength = 60) }
            row { comment("$revise, then mark it reviewed: its assumption becomes decided.", maxLineLength = 60) }
            row {
                button("Mark Reviewed") {
                    QuestionActions(project).reviewed(q)
                    close()
                }.primary().gap(RightGap.SMALL)
                link("Open in Specgate") {
                    close()
                    SpecgateWindow.select(project, Row.Answered(q).key)
                }
            }
        }.apply { border = JBUI.Borders.empty(10, 12) }
    }

    private fun blocks(q: Question) = if (q.blocks.isEmpty()) "blocks nothing yet" else "blocks ${q.blocks.joinToString(", ")}"
}

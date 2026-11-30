package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.project.Project
import com.rsaglobaltech.specgate.cli.Question

/**
 * Answering a question and marking its answer reviewed: `specgate answer` and
 * `answer --reviewed`, the same from the Questions tab and from the editor.
 */
class QuestionActions(private val project: Project) {
    private val commands = Commands(project)

    fun answer(q: Question, text: String, done: () -> Unit = {}) {
        val answer = text.trim()
        if (answer.isEmpty()) return
        commands.run("Answering ${q.id}", { it.answer(q.id, answer, q.change) }, q.file, Rows.assumptionsFile(q)) { a ->
            val revise = if (a.revise.isEmpty()) "" else " Revise ${a.revise.joinToString(", ")} so the spec says it,"
            commands.notify("${a.question} answered; ${a.assumption ?: "its assumption"} is in assumptions.md to review.$revise then mark it reviewed.")
            done()
        }
    }

    fun reviewed(q: Question, done: () -> Unit = {}) {
        commands.run("Reviewing ${q.id}", { it.reviewed(q.id, q.change) }, q.file, Rows.assumptionsFile(q)) { ids ->
            commands.notify("${ids.joinToString(", ").ifEmpty { q.id }} decided: ${q.id}'s answer is in the specification.")
            done()
        }
    }
}

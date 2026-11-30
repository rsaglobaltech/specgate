package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.Question
import com.rsaglobaltech.specgate.cli.Questions
import com.rsaglobaltech.specgate.cli.SpecgateCli
import com.rsaglobaltech.specgate.cli.WaitingRequirement

/** A line of the tool window's list: a section's title, or what waits in it. */
sealed interface Row {
    /** Survives a reload, so the selection stays on the same item. */
    val key: String

    data class Header(val title: String) : Row {
        override val key get() = "header:$title"
    }

    data class Open(val question: Question) : Row {
        override val key get() = "open:${question.change}:${question.id}"
    }

    data class Answered(val question: Question) : Row {
        override val key get() = "answered:${question.change}:${question.id}"
    }

    data class Waiting(val requirement: WaitingRequirement) : Row {
        override val key get() = "waiting:${requirement.requirement}"
    }
}

object Rows {
    const val OPEN = "To answer"
    const val ANSWERED = "To review"
    const val WAITING = "To ask"

    /** Sections in the order the work goes: answer, review, ask; an empty one is left out. */
    fun of(q: Questions): List<Row> = buildList {
        if (q.open.isNotEmpty()) {
            add(Row.Header("$OPEN (${q.open.size})"))
            q.open.forEach { add(Row.Open(it)) }
        }
        if (q.answered.isNotEmpty()) {
            add(Row.Header("$ANSWERED (${q.answered.size})"))
            q.answered.forEach { add(Row.Answered(it)) }
        }
        if (q.waiting.isNotEmpty()) {
            add(Row.Header("$WAITING (${q.waiting.size})"))
            q.waiting.forEach { add(Row.Waiting(it)) }
        }
    }

    /** Where a question's change is named: the project's own questions are not a change. */
    fun where(q: Question): String = if (q.change == SpecgateCli.PROJECT) "project" else "change ${q.change}"

    /** `assumptions.md` sits beside the question's `questions.md`, in its change or in docs/specs. */
    fun assumptionsFile(q: Question): String? =
        q.file?.substringBeforeLast('/', "")?.let { if (it.isEmpty()) "assumptions.md" else "$it/assumptions.md" }

    /** The tool window's tab: how much waits, at a glance. */
    fun title(q: Questions?): String {
        val n = count(q)
        return if (n == 0) "Questions" else "Questions ($n)"
    }

    /** The stripe button's title, seen with the window closed. */
    fun stripeTitle(q: Questions?): String {
        val n = count(q)
        return if (n == 0) "Specgate" else "Specgate ($n)"
    }

    private fun count(q: Questions?) = q?.let { it.open.size + it.answered.size + it.waiting.size } ?: 0

    /** The changes that have questions, in the CLI's order; the project's own first. */
    fun changes(q: Questions): List<String> =
        (q.open + q.answered).map { it.change }.distinct().sortedBy { if (it == SpecgateCli.PROJECT) 0 else 1 }

    /**
     * One change's questions. A requirement waiting for a question names no
     * change, so the filtered view leaves those out. Null keeps everything.
     */
    fun only(q: Questions, change: String?): Questions =
        if (change == null) q
        else Questions(q.open.filter { it.change == change }, q.answered.filter { it.change == change }, emptyList())

    /** The rows a gutter icon goes beside in one `questions.md`, by its path from the project root. */
    fun inFile(q: Questions, relative: String): List<Row> =
        q.open.filter { it.file == relative }.map { Row.Open(it) } +
            q.answered.filter { it.file == relative }.map { Row.Answered(it) }

    /**
     * The 0-based line that holds a question's id: the CLI's 1-based line
     * when it still names the id, else the first line that does (an unsaved
     * edit moved it), else null.
     */
    fun lineOf(lines: List<CharSequence>, id: String, hint: Int?): Int? {
        val word = Regex("(?<![\\w-])${Regex.escape(id)}(?![\\w-])")
        hint?.let { it - 1 }?.takeIf { it in lines.indices && word.containsMatchIn(lines[it]) }?.let { return it }
        return lines.indexOfFirst { word.containsMatchIn(it) }.takeIf { it >= 0 }
    }
}

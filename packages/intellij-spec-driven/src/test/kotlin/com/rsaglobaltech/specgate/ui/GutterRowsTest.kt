package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.Question
import com.rsaglobaltech.specgate.cli.Questions
import org.junit.Assert.assertEquals
import org.junit.Test

/** Which line of an open questions.md or assumptions.md gets a question's icon and form. */
class GutterRowsTest {
    private val dir = "docs/specs/changes/orders"
    private fun lines(name: String) =
        javaClass.getResource("/project/$dir/$name")!!.readText().lines()

    private val q1 = Question("Q1", "orders", "¿Qué moneda?", listOf("REQ-001"), emptyList(), null, "build", "$dir/questions.md", null)
    private val q2 = Question("Q2", "orders", "¿IVA incluido?", listOf("REQ-001"), emptyList(), "Sí, el precio incluye IVA", "build", "$dir/questions.md", null)
    private val questions = Questions(open = listOf(q1), answered = listOf(q2), waiting = emptyList())

    @Test
    fun `questions md marks each question on its own row`() {
        val rows = GutterMarks.rowsIn(questions, "$dir/questions.md", lines("questions.md"))
        val text = lines("questions.md")
        assertEquals(listOf("Q1", "Q2"), rows.map { (r, _) -> (r as? Row.Open)?.question?.id ?: (r as Row.Answered).question.id })
        rows.forEach { (r, line) ->
            val id = (r as? Row.Open)?.question?.id ?: (r as Row.Answered).question.id
            assertEquals(true, text[line].trimStart().startsWith("| $id"))
        }
    }

    @Test
    fun `assumptions md marks the assumption an answer left to review, by the question its Why names`() {
        val rows = GutterMarks.rowsIn(questions, "$dir/assumptions.md", lines("assumptions.md"))
        val (row, line) = rows.single()
        assertEquals("Q2", (row as Row.Answered).question.id)
        assertEquals(true, lines("assumptions.md")[line].startsWith("| A1 "))
    }

    @Test
    fun `another change's assumptions md marks nothing`() {
        assertEquals(emptyList<Pair<Row, Int>>(), GutterMarks.rowsIn(questions, "docs/specs/changes/other/assumptions.md", lines("assumptions.md")))
    }
}

package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.Question
import com.rsaglobaltech.specgate.cli.Questions
import com.rsaglobaltech.specgate.cli.WaitingRequirement
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class RowsTest {
    private fun q(id: String, change: String, file: String, line: Int, answer: String? = null) =
        Question(id, change, "text", emptyList(), emptyList(), answer, null, file, line)

    private val orders = "docs/specs/changes/orders/questions.md"
    private val questions = Questions(
        open = listOf(q("Q1", "orders", orders, 5), q("Q3", "project", "docs/specs/questions.md", 4)),
        answered = listOf(q("Q2", "orders", orders, 6, "yes")),
        waiting = listOf(WaitingRequirement("REQ-007", "Cancel")),
    )

    @Test
    fun `the changes with questions, the project's own first`() {
        assertEquals(listOf("project", "orders"), Rows.changes(questions))
    }

    @Test
    fun `one change's view keeps its questions and leaves out requirements with none`() {
        val only = Rows.only(questions, "orders")
        assertEquals(listOf("Q1"), only.open.map { it.id })
        assertEquals(listOf("Q2"), only.answered.map { it.id })
        assertEquals(emptyList<WaitingRequirement>(), only.waiting)
        assertEquals(questions, Rows.only(questions, null))
    }

    @Test
    fun `a file's gutter rows are its open and answered questions`() {
        assertEquals(listOf("open:orders:Q1", "answered:orders:Q2"), Rows.inFile(questions, orders).map { it.key })
    }

    @Test
    fun `the CLI's line is used while it still names the question`() {
        val lines = listOf("# Questions", "", "| ID | Q |", "|---|---|", "| Q1 | a |", "| Q2 | b |")
        assertEquals(4, Rows.lineOf(lines, "Q1", 5))
    }

    @Test
    fun `a row an unsaved edit moved is found by its id, not a longer one`() {
        val lines = listOf("| Q10 | a |", "| Q1 | b |")
        assertEquals(1, Rows.lineOf(lines, "Q1", 1))
        assertNull(Rows.lineOf(lines, "Q2", 1))
    }

    @Test
    fun `the stripe counts everything that waits`() {
        assertEquals("Specgate (4)", Rows.stripeTitle(questions))
        assertEquals("Specgate", Rows.stripeTitle(null))
    }
}

class ReqRowsTest {
    private fun req(id: String, category: String, change: String? = null, capability: String? = change) =
        com.rsaglobaltech.specgate.cli.Requirement(id, id, category, "", capability, change)

    private val status = com.rsaglobaltech.specgate.cli.ProjectStatus(
        4, 3,
        listOf(req("REQ-1", "DONE"), req("REQ-2", "NEEDS_TEST", "cart"), req("REQ-3", "NEEDS_STATUS_UPDATE", "cart"), req("REQ-4", "SOMETHING_NEW")),
        null,
    )

    @Test
    fun `groups go in the order the work does, apply first and delivered last`() {
        val rows = ReqRows.of(status)
        assertEquals(
            listOf("header:Ready to apply (1)", "req:REQ-3", "header:Needs its test (1)", "req:REQ-2", "header:Delivered (1)", "req:REQ-1", "header:Other (1)", "req:REQ-4"),
            rows.map { it.key },
        )
        assertEquals(listOf("req:REQ-3", "req:REQ-2"), ReqRows.of(status, "cart").filterIsInstance<ReqRow.Item>().map { it.key })
    }

    @Test
    fun `the tab counts delivered of total`() {
        assertEquals("Requirements 1/4", ReqRows.title(status))
        assertEquals("Requirements", ReqRows.title(null))
    }

    @Test
    fun `a requirement's text is in its change's delta, then in its capability`() {
        assertEquals(
            listOf("docs/specs/changes/cart/specs/cart/spec.md", "docs/specs/capabilities/cart/spec.md", "spec.md"),
            ReqRows.specFiles(req("REQ-2", "NEEDS_TEST", "cart")),
        )
        assertEquals(listOf("spec.md"), ReqRows.specFiles(req("REQ-1", "DONE")))
    }

    @Test
    fun `only apply, archive and check run from the next card`() {
        assertEquals(true, ReqRows.runnable(listOf("apply", "REQ-3")))
        assertEquals(false, ReqRows.runnable(listOf("change", "approve", "cart")))
    }
}

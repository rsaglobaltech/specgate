package com.rsaglobaltech.specgate.cli

import com.rsaglobaltech.specgate.ui.Row
import com.rsaglobaltech.specgate.ui.Rows
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class SpecgateCliTest {
    /** Printed by `specgate questions --json` (1.7.0) on a change with one open and one answered question. */
    private val fixture = javaClass.getResource("/questions.json")!!.readText()

    private fun cli(stdout: String, exit: Int = 0, seen: MutableList<List<String>> = mutableListOf()) =
        SpecgateCli({ args, _ -> seen += args; CliResult(exit, stdout, "") }, "/repo")

    @Test
    fun `reads open and answered questions from the CLI's document`() {
        val q = (cli(fixture).questions() as Outcome.Ok).value
        assertEquals(1, q.open.size)
        val open = q.open[0]
        assertEquals("Q1", open.id)
        assertEquals("orders", open.change)
        assertEquals(listOf("REQ-001"), open.blocks)
        assertEquals(listOf("EUR", "USD"), open.options)
        assertEquals("docs/specs/changes/orders/questions.md", open.file)
        assertEquals(5, open.line)
        assertNull(open.answer)
        assertEquals("Sí, el precio incluye IVA", q.answered.single().answer)
        assertTrue(q.waiting.isEmpty())
    }

    @Test
    fun `every command asks for JSON in the project's folder`() {
        val seen = mutableListOf<List<String>>()
        cli(fixture, seen = seen).questions()
        assertEquals(listOf("questions", "--project-dir", "/repo", "--json"), seen.single())
    }

    @Test
    fun `an answer is passed as one argument, with its change`() {
        val seen = mutableListOf<List<String>>()
        val out = """{"answer":{"question":"Q1","change":"orders","assumption":"A1","revise":["REQ-001"]},"status":[]}"""
        val a = (cli(out, seen = seen).answer("Q1", "EUR, with two decimals", "orders") as Outcome.Ok).value
        assertEquals(
            listOf("answer", "Q1", "EUR, with two decimals", "--change", "orders", "--project-dir", "/repo", "--json"),
            seen.single(),
        )
        assertEquals("A1", a.assumption)
        assertEquals(listOf("REQ-001"), a.revise)
    }

    @Test
    fun `the project's own questions are answered without --change`() {
        val seen = mutableListOf<List<String>>()
        cli("""{"answer":{"question":"Q1","change":"project","reviewed":["A2"]},"status":[]}""", seen = seen)
            .reviewed("Q1", SpecgateCli.PROJECT)
        assertEquals(listOf("answer", "Q1", "--reviewed", "--project-dir", "/repo", "--json"), seen.single())
    }

    @Test
    fun `a refusal carries the CLI's own message and fix`() {
        val out = """{"answer":null,"status":[{"severity":"error","code":"question_not_found","message":"No open change has a question Q9.","fix":"specgate questions"}]}"""
        val f = cli(out, exit = 1).answer("Q9", "x", null) as Outcome.Failed
        assertEquals("No open change has a question Q9.", f.message)
        assertEquals("specgate questions", f.fix)
        assertEquals("question_not_found", f.code)
    }

    @Test
    fun `output that is not JSON says which version is needed`() {
        val f = cli("Unknown command: questions").questions() as Outcome.Failed
        assertEquals("not_json", f.code)
    }

    @Test
    fun `no output reports the first line of stderr`() {
        val c = SpecgateCli({ _, _ -> CliResult(127, "", "\nenv: node: No such file or directory\n") }, "/repo")
        assertEquals("env: node: No such file or directory", (c.questions() as Outcome.Failed).message)
    }

    @Test
    fun `a CLI that does not finish is reported, not waited for`() {
        val c = SpecgateCli({ _, _ -> CliResult(-1, "", "", timedOut = true) }, "/repo")
        assertEquals("timeout", (c.questions() as Outcome.Failed).code)
    }

    @Test
    fun `ask returns the question it opened`() {
        val out = """{"ask":{"requirement":"REQ-001","change":"orders","question":"Q3","file":"docs/specs/changes/orders/questions.md"},"status":[]}"""
        val a = (cli(out).ask("REQ-001", "Which currency?") as Outcome.Ok).value
        assertEquals("Q3", a.question)
    }

    @Test
    fun `rows go answer, review, ask and skip an empty section`() {
        val q = (cli(fixture).questions() as Outcome.Ok).value
        val rows = Rows.of(q)
        assertEquals(Row.Header("To answer (1)"), rows[0])
        assertTrue(rows[1] is Row.Open)
        assertEquals(Row.Header("To review (1)"), rows[2])
        assertTrue(rows[3] is Row.Answered)
        assertEquals(4, rows.size)
        assertEquals("Questions (2)", Rows.title(q))
        assertEquals("docs/specs/changes/orders/assumptions.md", Rows.assumptionsFile(q.open[0]))
    }
}

class SpecgateLocatorTest {
    private val root = File("/work/shop/api")

    @Test
    fun `the configured path wins`() {
        assertEquals(File("/opt/specgate"), SpecgateLocator.locate(root, " /opt/specgate ", "/usr/bin", false) { true })
    }

    @Test
    fun `the project's own install comes before PATH, also from a folder above`() {
        val installed = setOf(File("/work/shop/node_modules/.bin/specgate"), File("/usr/bin/specgate"))
        assertEquals(
            File("/work/shop/node_modules/.bin/specgate"),
            SpecgateLocator.locate(root, "", "/usr/bin", false, ':') { it in installed },
        )
    }

    @Test
    fun `PATH is searched in order`() {
        val installed = setOf(File("/b/specgate"), File("/c/specgate"))
        assertEquals(File("/b/specgate"), SpecgateLocator.locate(root, null, "/a::/b:/c", false, ':') { it in installed })
    }

    @Test
    fun `on Windows npm's cmd shim is found`() {
        val installed = setOf(File("/work/shop/api/node_modules/.bin/specgate.cmd"))
        assertEquals(
            File("/work/shop/api/node_modules/.bin/specgate.cmd"),
            SpecgateLocator.locate(root, null, null, true, ';') { it in installed },
        )
    }

    @Test
    fun `nothing installed is null`() {
        assertNull(SpecgateLocator.locate(root, null, "/usr/bin", false, ':') { false })
    }
}

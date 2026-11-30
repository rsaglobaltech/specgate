package com.rsaglobaltech.specgate.cli

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The documents specgate 1.7.0 printed on a demo project, in tests/resources/cli. */
class ProjectJsonTest {
    private fun fixture(name: String) = javaClass.getResource("/cli/$name.json")!!.readText()

    private fun cli(name: String, exit: Int = 0, stderr: String = "", seen: MutableList<List<String>> = mutableListOf()) =
        SpecgateCli({ args, _ -> seen += args; CliResult(exit, fixture(name), stderr) }, "/repo")

    @Test
    fun `status lists each requirement, its change and the next command`() {
        val s = (cli("status").status() as Outcome.Ok).value
        assertEquals(3, s.total)
        assertEquals(listOf("REQ-001", "REQ-002", "REQ-003"), s.requirements.map { it.id })
        val req2 = s.requirements[1]
        assertEquals("DONE", req2.category)
        assertEquals("add-cart", req2.change)
        assertNull(s.requirements[0].change)
        assertTrue(s.next!!.command.startsWith("specgate "))
    }

    @Test
    fun `change list gives tasks and deltas`() {
        val c = (cli("change-list").changes() as Outcome.Ok).value
        val cart = c.open.single()
        assertEquals("add-cart", cart.id)
        assertEquals(4, cart.totalTasks)
        assertEquals(1, cart.deltaCount)
    }

    @Test
    fun `apply reports the status it wrote`() {
        val seen = mutableListOf<List<String>>()
        val a = (cli("apply-ok", seen = seen).apply("REQ-003") as Outcome.Ok).value
        assertEquals(Applied("REQ-003", "Implemented"), a)
        assertEquals(listOf("apply", "REQ-003", "--project-dir", "/repo", "--json"), seen.single())
    }

    @Test
    fun `apply's refusals carry the CLI's message and fix`() {
        val noTest = cli("apply-refused", 1).apply("REQ-003") as Outcome.Failed
        assertEquals("apply_no_test", noTest.code)
        assertTrue(noTest.fix!!.contains("write a test that names REQ-003"))
        assertEquals("done_tests_failed", (cli("apply-gate-failed", 1).apply("REQ-003") as Outcome.Failed).code)
    }

    @Test
    fun `archive's dry run says what it writes, and refuses a change not delivered`() {
        val seen = mutableListOf<List<String>>()
        val dry = (cli("archive-dry", seen = seen).archive("add-cart", dryRun = true) as Outcome.Ok).value
        assertTrue(dry.dryRun)
        assertEquals(2, dry.added)
        assertEquals(listOf("docs/specs/capabilities/add-cart/spec.md", "docs/specs/traceability.md"), dry.writes)
        assertEquals("archive_tasks_incomplete", dry.warnings.single().code)
        assertTrue("--dry-run" in seen.single())
        assertFalse((cli("archive-ok").archive("add-cart", dryRun = false) as Outcome.Ok).value.dryRun)
        assertEquals("archive_requirements_pending", (cli("archive-refused", 1).archive("add-cart", false) as Outcome.Failed).code)
    }

    @Test
    fun `a gate that passes and one that fails are both results`() {
        val ok = (cli("check").check() as Outcome.Ok).value
        assertTrue(ok.passed)
        assertEquals(listOf("ids", "changes", "validate", "architecture", "tests"), ok.stages.map { it.name }.take(5))
        val bad = (cli("check-failed", 1, stderr = "not ok 2 - REQ-003 total").check() as Outcome.Ok).value
        assertFalse(bad.passed)
        assertEquals("failed", bad.stages.first { it.name == "tests" }.result)
        assertEquals("check_tests_failed", bad.problems.single().code)
        assertEquals("not ok 2 - REQ-003 total", bad.log)
    }

    @Test
    fun `check names the project as its argument, having no --project-dir`() {
        val seen = mutableListOf<List<String>>()
        cli("check", seen = seen).check()
        cli("check-last", seen = seen).lastCheck()
        assertEquals(listOf(listOf("check", "/repo", "--json"), listOf("check", "--last", "/repo", "--json")), seen)
    }

    @Test
    fun `the last gate carries when and where it ran`() {
        val last = (cli("check-last").lastCheck() as Outcome.Ok).value!!
        assertTrue(last.passed)
        assertTrue(last.ranAt!!.startsWith("20"))
    }

    @Test
    fun `propose names the change it opened and its requirement range`() {
        val seen = mutableListOf<List<String>>()
        val p = (cli("propose", seen = seen).propose("add-payments", "enhancement", null) as Outcome.Ok).value
        assertEquals("add-payments", p.id)
        assertEquals(2, p.reqRange.size)
        assertEquals(listOf("propose", "add-payments", "--kind", "enhancement", "--project-dir", "/repo", "--json"), seen.single())
    }
}

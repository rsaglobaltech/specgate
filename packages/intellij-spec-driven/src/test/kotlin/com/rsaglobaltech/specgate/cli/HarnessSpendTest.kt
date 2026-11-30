package com.rsaglobaltech.specgate.cli

import com.rsaglobaltech.specgate.ui.Money
import com.rsaglobaltech.specgate.ui.Timeline
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Streams `harness run --format jsonl` printed (1.7.0): an agent piped through
 * `harness events --from claude` (its tokens and cost), a gate that failed every
 * attempt, an agent that is not installed, a dirty tree; and `harness doctor`.
 */
class HarnessSpendTest {
    private fun events(name: String) =
        javaClass.getResource("/cli/$name.jsonl")!!.readText().lines().filter { it.isNotBlank() }.mapNotNull(HarnessJson::parse)

    @Test
    fun `an agent that reports usage streams what it holds while it works, then what it cost`() {
        val e = events("harness-cost")
        assertEquals("claude-sonnet-4-5", e.filterIsInstance<HarnessEvent.Model>().single().model)
        val live = e.filterIsInstance<HarnessEvent.Usage>().filterNot { it.final }
        assertEquals(listOf(35_000L, 46_000L), live.map { it.context })
        assertEquals("46k of 200k context · 1.3k out", Timeline.working(live.last()))
        val final = e.filterIsInstance<HarnessEvent.Usage>().single { it.final }
        assertEquals(0.31, final.spend.cost!!, 1e-9)
        assertEquals(48_200L, final.spend.input)
        assertEquals("Spent $0.31", Timeline.describe(final)!!.text)
        assertEquals("48.2k in · 3.1k out · 43k cache", Timeline.describe(final)!!.aside)
    }

    @Test
    fun `a result adds up what its attempts reported`() {
        val r = (events("harness-cost").last() as HarnessEvent.RunEnd).results.single()
        assertTrue(r.spend.reported)
        assertEquals(0.31, r.spend.cost!!, 1e-9)
        assertEquals("REQ-003 passed the gate", Timeline.result(r).text)
        assertEquals("1 attempt · $0.31 · harness/REQ-003", Timeline.result(r).aside)
    }

    @Test
    fun `an agent that reports nothing leaves the cost unknown, not zero`() {
        val r = (events("harness-pass").last() as HarnessEvent.RunEnd).results.single()
        assertFalse(r.spend.reported)
        assertNull(r.spend.cost)
        assertNull(Money.cost(r.spend))
        assertNull(Money.tokens(r.spend))
    }

    @Test
    fun `a gate that failed every attempt says at which stage, and keeps the work`() {
        val r = (events("harness-gate-fail").last() as HarnessEvent.RunEnd).results.single()
        assertEquals("fail", r.result)
        assertEquals(2, r.attempts)
        assertEquals("test command: npm test", r.failedStage)
        assertTrue(r.workPreserved)
        assertTrue(r.error!!.startsWith("Gate failed at: test command: npm test"))
    }

    @Test
    fun `an agent that is not installed refuses the run with its code and fix`() {
        val end = events("harness-agent-missing").single() as HarnessEvent.RunEnd
        assertTrue(end.results.isEmpty())
        val d = end.problems.single()
        assertEquals("harness_agent_unavailable", d.code)
        assertTrue(d.message.contains("is not installed"))
        assertTrue(d.message.contains("fix: Install"))
    }

    @Test
    fun `a dirty tree refuses the run`() {
        val d = (events("harness-dirty").single() as HarnessEvent.RunEnd).problems.single()
        assertTrue(d.message.startsWith("Working tree is not clean"))
    }

    @Test
    fun `doctor reads each agent even when one fails`() {
        val a = (HarnessJson.doctor(javaClass.getResource("/cli/doctor-missing.json")!!.readText()) as Outcome.Ok).value.single()
        assertEquals("nonexistent-agent-xyz", a.program)
        assertFalse(a.installed)
        assertTrue(a.fix!!.startsWith("Install"))
    }

    @Test
    fun `spend adds up, and stays unknown until something is reported`() {
        val a = Spend(input = 10, output = 2, cost = 0.10, reported = true)
        val b = Spend(input = 5, output = 1, cost = null, reported = true)
        assertEquals(Spend(15, 3, 0, 0, 0.10, true), a + b)
        assertNull((Spend.NONE + Spend.NONE).cost)
        assertEquals(Spend.NONE, Spend.sum(emptyList()))
    }
}

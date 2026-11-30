package com.rsaglobaltech.specgate.git

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** What git prints for the harness's branches, as the Branches tab reads it. */
class GitTextTest {
    @Test
    fun `only harness branches named after a requirement are the harness's`() {
        assertEquals("REQ-003", GitText.requirementOf("harness/REQ-003"))
        assertNull(GitText.requirementOf("harness/notes"))
        assertNull(GitText.requirementOf("feature/REQ-003"))
    }

    @Test
    fun `the last commit's subject says what the harness made of the work`() {
        // Subjects the harness writes (scripts/harness/run/attempt.ts), as they came out of a real run.
        assertEquals(Verdict.PASSED, GitText.verdictOf("feat(REQ-003): implement via specgate harness"))
        assertEquals(Verdict.FAILED, GitText.verdictOf("chore(REQ-003): attempt FAILED the gate — do not merge as is"))
        assertEquals(Verdict.UNVERIFIED, GitText.verdictOf("wip(REQ-003): UNVERIFIED — no gate ran"))
        assertEquals(Verdict.UNKNOWN, GitText.verdictOf("fix: something a person committed"))
        assertEquals(Verdict.UNKNOWN, GitText.verdictOf(null))
    }

    @Test
    fun `log lines split on the unit separator`() {
        val c = GitText.commits("1f0afa5e\u001ffeat(REQ-003): implement via specgate harness\u001fspecgate\u001f1795961799\n\n")
        assertEquals(1, c.size)
        assertEquals("specgate", c[0].author)
        assertEquals(1795961799L, c[0].time)
    }

    @Test
    fun `numstat keeps a rename's new path and marks binaries`() {
        val f = GitText.numstat("1\t0\tsrc/cart.js\n6\t0\ttest/cart.test.js\n-\t-\tlogo.png\n2\t1\tsrc/{old => new}/a.js\n0\t0\tb.js => c.js\n")
        assertEquals(listOf("src/cart.js", "test/cart.test.js", "logo.png", "src/new/a.js", "c.js"), f.map { it.path })
        assertEquals(-1, f[2].added)
        assertEquals(6, f[1].added)
    }
}

package com.rsaglobaltech.specgate.ui

import org.junit.Assert.assertEquals
import org.junit.Test

class MoneyTest {
    @Test
    fun `dollars round to cents, and a fraction of one does not read as nothing`() {
        assertEquals("$0.31", Money.usd(0.31))
        assertEquals("$1.92", Money.usd(1.9234))
        assertEquals("<$0.01", Money.usd(0.0004))
        assertEquals("$0.00", Money.usd(0.0))
    }

    @Test
    fun `tokens shorten by thousands and millions`() {
        assertEquals("950", Money.tokens(950))
        assertEquals("48.2k", Money.tokens(48_200))
        assertEquals("3k", Money.tokens(3_000))
        assertEquals("200k", Money.tokens(200_000))
        assertEquals("1.25M", Money.tokens(1_250_000))
    }

    @Test
    fun `a long path keeps its first folder and its file name`() {
        assertEquals("src/cart.js", shortPath("src/cart.js"))
        assertEquals(".specops/…/REQ-003-attempt-1-agent.md", shortPath(".specops/harness-prompts/2026/REQ-003-attempt-1-agent.md"))
        assertEquals(
            "REQ-003-2026-1…16-36-096Z-attempt-1-agent.md",
            shortPath(".specops/harness-prompts/REQ-003-2026-11-29T14-16-36-096Z-attempt-1-agent.md"),
        )
    }
}

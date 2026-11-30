package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.Spend
import java.util.Locale

/** Dollars and tokens, short enough for a side window. */
object Money {
    /** $0.31; under a cent, "<$0.01" rather than a misleading $0.00. */
    fun usd(d: Double): String = when {
        d <= 0.0 -> "$0.00"
        d < 0.01 -> "<$0.01"
        else -> String.format(Locale.ROOT, "$%.2f", d)
    }

    /** 950, 48.2k, 1.25M. */
    fun tokens(n: Long): String = when {
        n < 1_000 -> n.toString()
        n < 100_000 -> trim(String.format(Locale.ROOT, "%.1f", n / 1_000.0)) + "k"
        n < 1_000_000 -> (n / 1_000).toString() + "k"
        else -> trim(String.format(Locale.ROOT, "%.2f", n / 1_000_000.0)) + "M"
    }

    private fun trim(s: String) = if (s.contains('.')) s.trimEnd('0').trimEnd('.') else s

    /** "$0.31", or null when the agent did not say what it cost. */
    fun cost(s: Spend): String? = s.cost?.let(::usd)

    /** "48.2k in · 3.1k out · 41k cache", or null when nothing was reported. */
    fun tokens(s: Spend): String? = if (!s.reported) null else listOfNotNull(
        "${tokens(s.input)} in",
        "${tokens(s.output)} out",
        (s.cacheRead + s.cacheWrite).takeIf { it > 0 }?.let { "${tokens(it)} cache" },
    ).joinToString(" · ")

    /** The command that makes Claude Code report its tokens and cost to the harness (docs/agent-setup.md). */
    const val CLAUDE_WITH_COST =
        "claude -p --output-format stream-json --verbose --permission-mode acceptEdits < {prompt_file} | specgate harness events --from claude"
}

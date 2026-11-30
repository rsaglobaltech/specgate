package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.HarnessEvent
import com.rsaglobaltech.specgate.cli.RequirementResult

/** A line of the Harness tab's timeline. */
data class TimelineItem(val tone: Tone, val text: String, val aside: String? = null) {
    enum class Tone { START, AGENT, GATE_PASS, GATE_FAIL, PASS, FAIL, QUESTION, NOTE, SPEND, END }
}

/** What each event of the stream reads as; output and unknown events are not timeline lines. */
object Timeline {
    fun describe(e: HarnessEvent): TimelineItem? = when (e) {
        is HarnessEvent.RunStart -> TimelineItem(
            TimelineItem.Tone.START,
            "Run started: ${e.queue.joinToString(", ").ifEmpty { "every pending requirement" }}",
            e.maxAttempts?.let { "up to $it attempts each" },
        )
        is HarnessEvent.Attempt -> if (e.started) {
            TimelineItem(TimelineItem.Tone.START, "${e.req} · attempt ${e.attempt}${e.max?.let { " of $it" } ?: ""}")
        } else {
            val ok = e.result == "pass"
            TimelineItem(
                if (ok) TimelineItem.Tone.GATE_PASS else TimelineItem.Tone.GATE_FAIL,
                "Attempt ${e.attempt} ${if (ok) "passed" else "failed"}",
                if (ok) null else e.stage?.let(::stage),
            )
        }
        is HarnessEvent.AgentStart -> TimelineItem(TimelineItem.Tone.AGENT, "The agent is working${e.role?.takeIf { it != "agent" }?.let { " ($it)" } ?: ""}…")
        is HarnessEvent.AgentEnd -> TimelineItem(
            if (e.exit == 0 && !e.timedOut) TimelineItem.Tone.AGENT else TimelineItem.Tone.GATE_FAIL,
            when {
                e.timedOut -> "The agent timed out"
                e.exit == 0 -> "The agent finished"
                else -> "The agent exited with ${e.exit}"
            },
            e.ms?.let { GatePanel.duration(it) },
        )
        is HarnessEvent.GateStart -> null
        is HarnessEvent.Gate -> {
            val ok = e.result == "pass" || e.result == "passed"
            TimelineItem(
                if (ok) TimelineItem.Tone.GATE_PASS else TimelineItem.Tone.GATE_FAIL,
                "Gate · ${e.stage}",
                listOfNotNull(
                    e.pass?.let { "$it passed" },
                    e.fail?.takeIf { it > 0 }?.let { "$it failed" },
                    e.ms?.let { GatePanel.duration(it) },
                ).joinToString(" · ").ifEmpty { null },
            )
        }
        is HarnessEvent.Note -> e.text.takeIf { it.isNotBlank() }?.let {
            TimelineItem(TimelineItem.Tone.NOTE, it.lineSequence().first().take(160))
        }
        is HarnessEvent.Question -> TimelineItem(TimelineItem.Tone.QUESTION, "The agent asked${e.id?.let { " ($it)" } ?: ""}: ${e.text}")
        is HarnessEvent.Model -> TimelineItem(TimelineItem.Tone.NOTE, "Model: ${e.model}")
        // While it works, the agent's line shows what it holds (HarnessPanel); at its end, one line.
        is HarnessEvent.Usage -> if (!e.final) null else TimelineItem(
            TimelineItem.Tone.SPEND,
            Money.cost(e.spend)?.let { "Spent $it" } ?: "Spent",
            Money.tokens(e.spend),
        )
        is HarnessEvent.Result -> result(e.result)
        is HarnessEvent.RunEnd -> TimelineItem(
            TimelineItem.Tone.END,
            when {
                e.problems.any { it.severity == "error" } && e.results.isEmpty() -> "The run did not start"
                e.stoppedBy != null -> "Run stopped"
                else -> "Run finished"
            },
            e.results.groupingBy { it.result }.eachCount().entries.joinToString(" · ") { "${it.value} ${it.key}" }.ifEmpty { null },
        )
        is HarnessEvent.Output, is HarnessEvent.Other -> null
    }

    fun result(r: RequirementResult): TimelineItem = when (r.result) {
        "pass" -> TimelineItem(
            TimelineItem.Tone.PASS,
            "${r.requirement} passed the gate",
            listOfNotNull(r.attempts?.let(::attempts), Money.cost(r.spend), r.branch).joinToString(" · "),
        )
        "question" -> TimelineItem(TimelineItem.Tone.QUESTION, "${r.requirement} waits for an answer")
        else -> TimelineItem(
            TimelineItem.Tone.FAIL,
            "${r.requirement} " + when (r.result) {
                "fail", "" -> "failed the gate"
                "skipped" -> "was skipped"
                else -> r.result
            },
            listOfNotNull(r.attempts?.let(::attempts), Money.cost(r.spend), r.branch?.takeIf { r.workPreserved }?.let { "work kept on $it" })
                .joinToString(" · ").ifEmpty { null },
        )
    }

    /** "46k context · 1.3k out": what an agent at work holds, from its live usage lines. */
    fun working(e: HarnessEvent.Usage): String? = listOfNotNull(
        e.context?.let { c -> "${Money.tokens(c)}${e.window?.takeIf { it > 0 }?.let { w -> " of ${Money.tokens(w)}" } ?: ""} context" },
        e.spend.output.takeIf { it > 0 }?.let { "${Money.tokens(it)} out" },
    ).joinToString(" · ").ifEmpty { null }

    fun attempts(n: Int) = if (n == 1) "1 attempt" else "$n attempts"

    /** Where an attempt stopped, in words; a gate stage keeps its own name. */
    private fun stage(s: String) = when (s) {
        "no-op" -> "nothing changed"
        "agent" -> "in the agent"
        else -> "at $s"
    }
}

package com.rsaglobaltech.specgate.cli

import com.google.gson.JsonObject

/**
 * One line of `specgate harness run --format jsonl` (docs/harness-control.md;
 * `HarnessStreamEvent` in @rsaglobaltech/specgate/api). Unknown types are
 * kept as [Other], so a newer CLI never breaks the stream.
 */
sealed interface HarnessEvent {
    val req: String? get() = null

    data class RunStart(val queue: List<String>, val maxAttempts: Int?) : HarnessEvent
    data class Attempt(override val req: String?, val attempt: Int, val started: Boolean, val max: Int?, val result: String?, val stage: String?) : HarnessEvent
    data class AgentStart(override val req: String?, val attempt: Int, val role: String?) : HarnessEvent
    data class AgentEnd(override val req: String?, val attempt: Int, val exit: Int?, val timedOut: Boolean, val ms: Long?) : HarnessEvent
    data class Output(override val req: String?, val stream: String, val text: String) : HarnessEvent
    data class GateStart(override val req: String?, val stage: String) : HarnessEvent
    data class Gate(override val req: String?, val stage: String, val result: String, val ms: Long?, val pass: Int?, val fail: Int?) : HarnessEvent
    /** What the agent's adapter reports: a tool call (`step`) or its words (`message`). */
    data class Note(override val req: String?, val kind: String, val text: String) : HarnessEvent
    data class Question(override val req: String?, val text: String, val id: String?) : HarnessEvent
    /** The model the agent's adapter says it runs. */
    data class Model(override val req: String?, val model: String) : HarnessEvent
    /**
     * What the agent has spent, as its adapter reports it (`harness events --from
     * claude`): while it works, the context it holds and the tokens it wrote; at
     * its end (`final`), the session's tokens and cost.
     */
    data class Usage(override val req: String?, val attempt: Int, val final: Boolean, val context: Long?, val window: Long?, val spend: Spend) : HarnessEvent
    data class Result(override val req: String?, val result: RequirementResult) : HarnessEvent
    data class RunEnd(val results: List<RequirementResult>, val problems: List<Diagnostic>, val stoppedBy: String?) : HarnessEvent
    data class Other(val type: String) : HarnessEvent
}

/** A requirement's result in the run: pass, fail, question, skipped… */
data class RequirementResult(
    val requirement: String,
    val result: String,
    val attempts: Int?,
    val branch: String?,
    val error: String?,
    val workPreserved: Boolean,
    val durationMs: Long?,
    /** What its attempts' agents reported spending; [Spend.NONE] when none did. */
    val spend: Spend = Spend.NONE,
    /** The gate stage its last attempt stopped at, when it failed there. */
    val failedStage: String? = null,
)

/**
 * Tokens and dollars, as an agent's adapter reported them. Only the agent knows
 * what it spent: one that reports nothing leaves [reported] false, and the cost
 * stays unknown rather than zero.
 */
data class Spend(
    val input: Long = 0,
    val output: Long = 0,
    val cacheRead: Long = 0,
    val cacheWrite: Long = 0,
    /** In US dollars; null when no report said. */
    val cost: Double? = null,
    val reported: Boolean = false,
) {
    operator fun plus(o: Spend) = Spend(
        input + o.input, output + o.output, cacheRead + o.cacheRead, cacheWrite + o.cacheWrite,
        if (cost == null && o.cost == null) null else (cost ?: 0.0) + (o.cost ?: 0.0),
        reported || o.reported,
    )

    companion object {
        val NONE = Spend()

        fun sum(all: Iterable<Spend>) = all.fold(NONE, Spend::plus)
    }
}

/** One agent `harness doctor` checked: installed, and whether it answered the probe. */
data class AgentCheck(
    val agent: String,
    val program: String?,
    val installed: Boolean,
    val answered: Boolean?,
    val reason: String?,
    val fix: String?,
    /** With `sandbox: { engine: sbx }`: the credential its provider needs in a sandbox, and whether sbx holds it. */
    val credential: SandboxCredential? = null,
)

data class SandboxCredential(val provider: String, val held: Boolean)

object HarnessJson {
    /** `harness doctor --json`: each agent the pending requirements would get. */
    fun doctor(json: String): Outcome<List<AgentCheck>> {
        // An agent that fails is an error in `status`, and the point of asking:
        // the checks are read whenever they are there.
        val agents = parseObject(json)?.obj("doctor")?.array("agents")
            ?: return SpecgateJson.read(json, "doctor") { emptyList() }
        return Outcome.Ok(
            agents.mapNotNull { it as? JsonObject }.mapNotNull { a ->
                a.string("agent")?.let {
                    val credential = a.obj("credential")?.let { c ->
                        c.string("provider")?.let { p -> SandboxCredential(p, c.bool("held") ?: false) }
                    }
                    AgentCheck(it, a.string("program"), a.bool("installed") ?: false, a.bool("answered"), a.string("reason"), a.string("fix"), credential)
                }
            },
        )
    }

    fun parse(line: String): HarnessEvent? {
        val o = parseObject(line) ?: return null
        val type = o.string("type") ?: return null
        val req = o.string("req")
        val attempt = o.int("attempt") ?: 0
        return when (type) {
            "run-start" -> HarnessEvent.RunStart(o.array("queue").mapNotNull { it.asStringOrNull() }, o.int("maxAttempts"))
            "attempt" -> HarnessEvent.Attempt(req, attempt, o.string("state") == "start", o.int("max"), o.string("result"), o.string("stage"))
            "agent-start" -> HarnessEvent.AgentStart(req, attempt, o.string("role"))
            "agent-end" -> HarnessEvent.AgentEnd(req, attempt, o.int("exit"), o.bool("timedOut") ?: false, o.long("ms"))
            "output" -> HarnessEvent.Output(req, o.string("stream") ?: "stdout", o.string("text") ?: "")
            "gate-start" -> HarnessEvent.GateStart(req, o.string("stage") ?: "")
            "gate" -> HarnessEvent.Gate(req, o.string("stage") ?: "", o.string("result") ?: "", o.long("ms"), o.int("pass"), o.int("fail"))
            "step", "message" -> HarnessEvent.Note(req, type, note(o))
            "question" -> HarnessEvent.Question(req, o.string("text") ?: "", o.string("id"))
            "agent" -> o.string("model")?.let { HarnessEvent.Model(req, it) } ?: HarnessEvent.Other(type)
            "usage" -> HarnessEvent.Usage(
                req, attempt, o.bool("final") == true, o.long("context"), o.long("window"),
                if (o.bool("final") == true) spend(o) else Spend(output = o.long("output") ?: 0),
            )
            "result" -> o.obj("result")?.let(::result)?.let { HarnessEvent.Result(req ?: it.requirement, it) }
            "run-end" -> HarnessEvent.RunEnd(
                results = o.obj("report")?.array("results")?.mapNotNull { (it as? JsonObject)?.let(::result) } ?: emptyList(),
                problems = o.array("status").mapNotNull { diagnostic(it) },
                stoppedBy = o.obj("report")?.obj("stopped")?.string("by"),
            )
            else -> HarnessEvent.Other(type)
        }
    }

    /** A message's text, or a step as `tool target` and what it did: `Edit src/a.js +3 −1`, `Bash npm test · 4 passed`. */
    private fun note(o: JsonObject): String {
        o.string("text")?.let { return it }
        val tool = o.string("tool") ?: return ""
        val lines = listOfNotNull(o.int("added")?.let { "+$it" }, o.int("removed")?.takeIf { it > 0 }?.let { "−$it" })
            .joinToString(" ").ifEmpty { null }
        val tests = o.int("pass")?.let { p -> listOfNotNull("$p passed", o.int("fail")?.takeIf { it > 0 }?.let { "$it failed" }).joinToString(", ") }
        val failed = "failed".takeIf { o.string("result") == "error" }
        val head = listOfNotNull(tool, o.string("target")?.ifBlank { null }, lines).joinToString(" ")
        return listOfNotNull(head, tests, failed).joinToString(" · ")
    }

    private fun result(o: JsonObject): RequirementResult? = o.string("requirement")?.let { id -> RequirementResult(
        requirement = id,
        result = o.string("result") ?: "",
        attempts = o.int("attempts"),
        branch = o.string("branch"),
        error = o.string("error"),
        workPreserved = o.bool("workPreserved") ?: false,
        durationMs = o.long("durationMs"),
        spend = Spend.sum(
            o.array("attemptLog").flatMap { a -> (a as? JsonObject)?.array("usage") ?: emptyList() }
                .mapNotNull { (it as? JsonObject)?.let(::spend) },
        ),
        failedStage = o.array("attemptLog").lastOrNull()?.let { it as? JsonObject }?.string("gateStage"),
    ) }

    /** One usage report: `input`, `output`, `cacheRead`, `cacheWrite` and `cost` in USD. */
    private fun spend(o: JsonObject) = Spend(
        input = o.long("input") ?: 0,
        output = o.long("output") ?: 0,
        cacheRead = o.long("cacheRead") ?: 0,
        cacheWrite = o.long("cacheWrite") ?: 0,
        cost = o.double("cost")?.takeIf { it >= 0 },
        reported = true,
    )

    /** `harness run` arguments for the Harness tab's form. */
    fun runArgs(requirements: List<String>, agent: String?, maxAttempts: Int, allowDirty: Boolean, projectDir: String): List<String> =
        listOf("harness", "run") +
            requirements.flatMap { listOf("--req", it) } +
            (agent?.takeIf { it.isNotBlank() }?.let { listOf("--agent", it) } ?: emptyList()) +
            listOf("--max-attempts", maxAttempts.toString()) +
            (if (allowDirty) listOf("--allow-dirty") else emptyList()) +
            listOf("--project-dir", projectDir, "--format", "jsonl")
}

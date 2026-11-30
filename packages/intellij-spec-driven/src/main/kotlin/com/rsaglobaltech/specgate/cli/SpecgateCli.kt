package com.rsaglobaltech.specgate.cli

/** What running the CLI printed. */
data class CliResult(
    val exitCode: Int,
    val stdout: String,
    val stderr: String,
    val timedOut: Boolean = false,
    val cancelled: Boolean = false,
)

/** Runs `specgate <args>`; the IDE runs a process, the tests answer from a fixture. */
fun interface Runner {
    fun run(args: List<String>, timeoutMs: Int): CliResult
}

/**
 * The commands the plugin uses, each with `--json`. No Markdown is read or
 * written here: `questions.md` and `assumptions.md` change only through the
 * CLI, so the IDE and the terminal can never disagree about the format.
 */
class SpecgateCli(private val runner: Runner, private val projectDir: String) {
    fun questions(): Outcome<Questions> = call(listOf("questions"), SpecgateJson::questions)

    fun answer(question: String, text: String, change: String?): Outcome<SpecgateJson.Answered> =
        call(listOf("answer", question, text) + changeFlag(change), SpecgateJson::answered)

    fun reviewed(question: String, change: String?): Outcome<List<String>> =
        call(listOf("answer", question, "--reviewed") + changeFlag(change), SpecgateJson::reviewed)

    fun ask(requirement: String, text: String): Outcome<SpecgateJson.Asked> =
        call(listOf("ask", requirement, text), SpecgateJson::asked)

    fun status(): Outcome<ProjectStatus> = call(listOf("status"), parse = ProjectJson::status, timeoutMs = LONG)

    fun changes(): Outcome<Changes> = call(listOf("change", "list"), ProjectJson::changes)

    /** Runs the gate for the requirement, so as long as the project's tests take. */
    fun apply(requirement: String): Outcome<Applied> =
        call(listOf("apply", requirement), ProjectJson::applied, timeoutMs = GATE)

    fun archive(change: String, dryRun: Boolean): Outcome<Archived> =
        call(listOf("archive", change) + (if (dryRun) listOf("--dry-run") else emptyList()), ProjectJson::archived, timeoutMs = LONG)

    fun propose(id: String, kind: String?, capability: String?): Outcome<Proposed> = call(
        listOf("propose", id) +
            (kind?.let { listOf("--kind", it) } ?: emptyList()) +
            (capability?.let { listOf("--capability", it) } ?: emptyList()),
        ProjectJson::proposed,
    )

    /** The whole gate, with the project's tests. Its stderr is the tests' output, kept for the log. */
    fun check(): Outcome<GateRun> =
        call(listOf("check", projectDir), timeoutMs = GATE, dirFlag = false, raw = { r -> ProjectJson.check(r.stdout, r.stderr) })

    /** `check` names its folder as an argument; it has no `--project-dir`. */
    fun lastCheck(): Outcome<GateRun?> = call(listOf("check", "--last", projectDir), ProjectJson::lastCheck, dirFlag = false)

    /** Asks a running harness to stop: after the requirement in progress, or now. */
    fun stopHarness(now: Boolean): Outcome<Boolean> = call(
        listOf("harness", "stop", if (now) "--now" else "--after-current"),
        { json -> SpecgateJson.read(json, "stop") { o -> o.bool("requested") ?: false } },
    )

    /** Whether each agent the harness would run is installed and answers (it probes them: seconds each). */
    fun doctor(): Outcome<List<AgentCheck>> = call(listOf("harness", "doctor"), HarnessJson::doctor, timeoutMs = LONG)

    /** The specgate skills `.agents/skills/` would get; with `dryRun` it writes nothing and says what is missing. */
    fun skills(dryRun: Boolean): Outcome<Skills> =
        call(listOf("agents", "init", "--format", "skills") + (if (dryRun) listOf("--dry-run") else emptyList()), AgentsJson::skills)

    /** Adds specgate's MCP server to JetBrains Air's configuration: the user's own, every project's. */
    fun connectJetBrains(): Outcome<AgentsConnected> = connect("jetbrains")

    /**
     * `mcp install --client <client>`: claude-code and opencode write the project's
     * file (the CLI runs in the project), codex and jetbrains the user's own.
     */
    fun connect(client: String): Outcome<AgentsConnected> =
        call(listOf("mcp", "install", "--client", client), dirFlag = false, raw = { r -> AgentsJson.connected(r.stdout) })

    /** `agents init --tool <tool>`: the tool's commands and skills; with `dryRun`, what is missing. */
    fun agentFiles(tool: String, dryRun: Boolean): Outcome<Skills> =
        call(listOf("agents", "init", "--tool", tool) + (if (dryRun) listOf("--dry-run") else emptyList()), AgentsJson::skills)

    /** The harness's agent command (`harness.config.yaml`). */
    fun agent(): Outcome<String?> = call(listOf("config", "get", "agent"), AgentsJson::agent)

    /** Sets the harness's agent command, as `specgate config set agent` does. */
    fun setAgent(command: String): Outcome<String?> = call(listOf("config", "set", "agent", command), AgentsJson::agent)

    /** The project's questions live in `docs/specs/questions.md`; `--change` names a change only. */
    private fun changeFlag(change: String?): List<String> =
        if (change.isNullOrBlank() || change == PROJECT) emptyList() else listOf("--change", change)

    private fun <T> call(
        args: List<String>,
        parse: ((String) -> Outcome<T>)? = null,
        timeoutMs: Int = SHORT,
        raw: ((CliResult) -> Outcome<T>)? = null,
        dirFlag: Boolean = true,
    ): Outcome<T> {
        val r = try {
            runner.run(args + (if (dirFlag) listOf("--project-dir", projectDir) else emptyList()) + "--json", timeoutMs)
        } catch (e: Exception) {
            return Outcome.Failed("Could not run specgate: ${e.message}", fix = "Set its path in Settings | Tools | Specgate.")
        }
        if (r.cancelled) return Outcome.Failed("Cancelled.", code = "cancelled")
        if (r.timedOut) return Outcome.Failed("specgate did not finish in time.", code = "timeout")
        if (r.stdout.isBlank()) {
            val why = r.stderr.lineSequence().map { it.trim() }.firstOrNull { it.isNotEmpty() }
            return Outcome.Failed(why ?: "specgate printed nothing (exit ${r.exitCode}).", code = "no_output")
        }
        return raw?.invoke(r) ?: parse!!(r.stdout)
    }

    companion object {
        const val PROJECT = "project"

        /** Reading the specification. */
        const val SHORT = 60_000

        /** Reading it on a large project: `status` takes seconds over 800 requirements. */
        const val LONG = 120_000

        /** The gate runs the project's tests. */
        const val GATE = 30 * 60_000
    }
}

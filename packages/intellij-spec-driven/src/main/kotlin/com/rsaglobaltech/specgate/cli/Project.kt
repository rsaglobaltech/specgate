package com.rsaglobaltech.specgate.cli

import com.google.gson.JsonElement
import com.google.gson.JsonObject

/**
 * The documents of `status`, `change list`, `apply`, `archive`, `check` and
 * `propose`. `status` and `change list` are frozen from 1.0
 * (contract/surface.json); the others are not, so every key is optional and
 * a command is judged by its `status` diagnostics, as the CLI's exit code is.
 */

/** One requirement of `specgate status --json` and what it still needs. */
data class Requirement(
    val id: String,
    val title: String,
    /** DONE, NEEDS_TEST, NEEDS_IMPLEMENTATION, NEEDS_EVERYTHING, NEEDS_FEATURE, NEEDS_STATUS_UPDATE, WAITING_FOR_ANSWER. */
    val category: String,
    val needs: String,
    val capability: String?,
    /** The open change that delivers it; null once it is in the specification. */
    val change: String?,
)

/** The command `status` names as the next one; a placeholder needs words from a person. */
data class Next(val command: String, val argv: List<String>, val placeholder: Boolean)

data class ProjectStatus(
    val total: Int,
    val pending: Int,
    val requirements: List<Requirement>,
    val next: Next?,
) {
    val done: Int get() = total - pending
}

/** An open change of `specgate change list --json`. */
data class Change(
    val id: String,
    val status: String,
    val kind: String?,
    val rigor: String?,
    val completedTasks: Int,
    val totalTasks: Int,
    val deltaCount: Int,
)

data class Changes(val open: List<Change>, val archived: Int)

/** `apply --json`: the requirement and the status it now has. */
data class Applied(val id: String, val status: String)

/** `archive --json`, done or `--dry-run`: what it writes into the specification. */
data class Archived(
    val change: String,
    val archivedAs: String?,
    val added: Int,
    val modified: Int,
    val removed: Int,
    val writes: List<String>,
    val deletes: List<String>,
    val warnings: List<Diagnostic>,
    val dryRun: Boolean,
)

/** One stage of the gate: ids, changes, validate, architecture, tests, scenarios, quality… */
data class Stage(
    val name: String,
    val command: String?,
    /** passed, failed, skipped. */
    val result: String,
    val ms: Long?,
    val findings: List<Diagnostic>,
)

/** A run of the gate, `check` or `check --last`. */
data class GateRun(
    val passed: Boolean,
    val stages: List<Stage>,
    val problems: List<Diagnostic>,
    val ranAt: String? = null,
    val branch: String? = null,
    val commit: String? = null,
    val testCommand: String? = null,
    /** What the CLI wrote on stderr: the tests' own output when they fail. */
    val log: String = "",
)

/** `propose --json`: the change it opened. */
data class Proposed(val id: String, val path: String?, val reqRange: List<String>, val created: List<String>)

object ProjectJson {
    fun status(json: String): Outcome<ProjectStatus> = root(json, "requirements") { o ->
        ProjectStatus(
            total = o.int("total") ?: 0,
            pending = o.int("pending") ?: 0,
            requirements = o.array("requirements").mapNotNull { requirement(it) },
            next = o.obj("next")?.let { n ->
                val command = n.string("command") ?: return@let null
                Next(command, n.array("argv").mapNotNull { it.asStringOrNull() }, n.bool("placeholder") ?: false)
            },
        )
    }

    fun changes(json: String): Outcome<Changes> = root(json, "changes") { o ->
        Changes(
            open = o.array("changes").mapNotNull { el ->
                val c = el as? JsonObject ?: return@mapNotNull null
                Change(
                    id = c.string("id") ?: return@mapNotNull null,
                    status = c.string("status") ?: "",
                    kind = c.string("kind"),
                    rigor = c.string("rigor"),
                    completedTasks = c.int("completedTasks") ?: 0,
                    totalTasks = c.int("totalTasks") ?: 0,
                    deltaCount = c.int("deltaCount") ?: 0,
                )
            },
            archived = o.int("archived") ?: 0,
        )
    }

    fun applied(json: String): Outcome<Applied> = SpecgateJson.read(json, "requirement") { o ->
        Applied(o.string("id") ?: "", o.string("status") ?: "")
    }

    fun archived(json: String): Outcome<Archived> = SpecgateJson.read(json, "archive") { o ->
        val totals = o.obj("totals")
        Archived(
            change = o.string("change") ?: "",
            archivedAs = o.string("archivedAs"),
            added = totals?.int("added") ?: 0,
            modified = totals?.int("modified") ?: 0,
            removed = totals?.int("removed") ?: 0,
            writes = o.array("writes").mapNotNull { (it as? JsonObject)?.string("file") },
            deletes = o.array("deletes").mapNotNull { (it as? JsonObject)?.string("file") ?: it.asStringOrNull() },
            warnings = o.array("warnings").mapNotNull { diagnostic(it) },
            dryRun = o.bool("dryRun") ?: false,
        )
    }

    fun proposed(json: String): Outcome<Proposed> = SpecgateJson.read(json, "change") { o ->
        Proposed(
            id = o.string("id") ?: "",
            path = o.string("path"),
            reqRange = o.array("reqRange").mapNotNull { it.asStringOrNull() },
            created = o.array("created").mapNotNull { it.asStringOrNull() },
        )
    }

    /**
     * `check --json`. A gate that fails still answers with its stages, so it
     * is a result, not a failure: Failed means the gate did not run.
     */
    fun check(json: String, log: String = ""): Outcome<GateRun> {
        val o = parseObject(json) ?: return notJson()
        val problems = o.array("status").mapNotNull { diagnostic(it) }
        val stages = o.array("stages").mapNotNull { stage(it) }
        if (stages.isEmpty()) return failed(problems, "the gate")
        return Outcome.Ok(
            GateRun(
                passed = problems.none { it.severity == "error" } && stages.none { it.result == "failed" },
                stages = stages,
                problems = problems,
                testCommand = o.obj("check")?.string("testCommand") ?: o.obj("selection")?.string("command"),
                log = log,
            ),
        )
    }

    /** `check --last --json`: the last gate, or null when it never ran here. */
    fun lastCheck(json: String): Outcome<GateRun?> {
        val o = parseObject(json) ?: return notJson()
        val last = o.obj("lastCheck") ?: return Outcome.Ok(null)
        return Outcome.Ok(
            GateRun(
                passed = last.bool("passed") ?: false,
                stages = last.array("stages").mapNotNull { stage(it) },
                problems = o.array("status").mapNotNull { diagnostic(it) },
                ranAt = last.string("ranAt"),
                branch = last.string("branch"),
                commit = last.string("commit"),
                testCommand = last.obj("selection")?.string("command"),
            ),
        )
    }

    private fun requirement(el: JsonElement): Requirement? {
        val o = el as? JsonObject ?: return null
        return Requirement(
            id = o.string("id") ?: return null,
            title = o.string("title") ?: "",
            category = o.string("category") ?: "",
            needs = o.string("needs") ?: "",
            capability = o.string("capability"),
            change = o.string("change"),
        )
    }

    private fun stage(el: JsonElement): Stage? {
        val o = el as? JsonObject ?: return null
        return Stage(
            name = o.string("stage") ?: return null,
            command = o.string("command"),
            result = o.string("result") ?: "",
            ms = o.long("ms"),
            findings = o.array("findings").mapNotNull { diagnostic(it) },
        )
    }

    /** A document whose data sits at the top level, next to `status`, as `status` and `change list` do. */
    private fun <T> root(json: String, key: String, body: (JsonObject) -> T): Outcome<T> {
        val o = parseObject(json) ?: return notJson()
        val problems = o.array("status").mapNotNull { diagnostic(it) }
        if (!o.has(key) || problems.any { it.severity == "error" }) return failed(problems, "\"$key\"")
        return Outcome.Ok(body(o), problems)
    }

    private fun failed(problems: List<Diagnostic>, what: String): Outcome.Failed {
        val d = problems.firstOrNull { it.severity == "error" } ?: problems.firstOrNull()
        return Outcome.Failed(d?.message ?: "specgate answered without $what.", d?.fix, d?.code)
    }

    private fun notJson() = Outcome.Failed(
        "specgate did not answer with JSON. Is it 1.0 or later?",
        fix = "specgate --version",
        code = "not_json",
    )
}

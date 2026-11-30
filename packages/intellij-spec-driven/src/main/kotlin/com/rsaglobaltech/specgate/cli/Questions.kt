package com.rsaglobaltech.specgate.cli

import com.google.gson.JsonArray
import com.google.gson.JsonElement
import com.google.gson.JsonObject
import com.google.gson.JsonParser

/** One question of `specgate questions --json`: open, or answered and waiting for `--reviewed`. */
data class Question(
    val id: String,
    val change: String,
    val text: String,
    val blocks: List<String>,
    val options: List<String>,
    val answer: String?,
    val asked: String?,
    val file: String?,
    val line: Int?,
)

/** A requirement in Needs Clarification that no open question names: it waits for `specgate ask`. */
data class WaitingRequirement(val requirement: String, val title: String)

data class Questions(
    val open: List<Question>,
    val answered: List<Question>,
    val waiting: List<WaitingRequirement>,
) {
    val isEmpty: Boolean get() = open.isEmpty() && answered.isEmpty() && waiting.isEmpty()
}

/** A diagnostic of the `status` array every `--json` document carries. */
data class Diagnostic(val severity: String, val code: String, val message: String, val fix: String?)

/** What a command did: its document, or the diagnostics that say why it failed. */
sealed interface Outcome<out T> {
    data class Ok<T>(val value: T, val warnings: List<Diagnostic> = emptyList()) : Outcome<T>
    data class Failed(val message: String, val fix: String? = null, val code: String? = null) : Outcome<Nothing>
}

/** The `--json` documents of `questions`, `answer` and `ask`, read without trusting any key to be there. */
object SpecgateJson {
    fun questions(json: String): Outcome<Questions> = read(json, "questions") { doc ->
        Questions(
            open = doc.array("open").mapNotNull { question(it) },
            answered = doc.array("answered").mapNotNull { question(it) },
            waiting = doc.array("waitingWithoutQuestion").mapNotNull { el ->
                val o = el as? JsonObject ?: return@mapNotNull null
                val req = o.string("requirement") ?: return@mapNotNull null
                WaitingRequirement(req, o.string("title") ?: "")
            },
        )
    }

    /** `answer --json`: the assumption it added and the requirements to revise. */
    data class Answered(val question: String, val change: String, val assumption: String?, val revise: List<String>)

    fun answered(json: String): Outcome<Answered> = read(json, "answer") { o ->
        Answered(
            question = o.string("question") ?: "",
            change = o.string("change") ?: "",
            assumption = o.string("assumption"),
            revise = o.array("revise").mapNotNull { it.asStringOrNull() },
        )
    }

    /** `answer --reviewed --json`: the assumptions now decided. */
    fun reviewed(json: String): Outcome<List<String>> = read(json, "answer") { o ->
        o.array("reviewed").mapNotNull { it.asStringOrNull() }
    }

    /** `ask --json`: the question it opened. */
    data class Asked(val requirement: String, val change: String, val question: String, val file: String?)

    fun asked(json: String): Outcome<Asked> = read(json, "ask") { o ->
        Asked(
            requirement = o.string("requirement") ?: "",
            change = o.string("change") ?: "",
            question = o.string("question") ?: "",
            file = o.string("file"),
        )
    }

    internal fun <T> read(json: String, key: String, body: (JsonObject) -> T): Outcome<T> {
        val root = try {
            JsonParser.parseString(json.trim()) as? JsonObject
        } catch (e: Exception) {
            null
        } ?: return Outcome.Failed(
            "specgate did not answer with JSON. Is it 1.0 or later?",
            fix = "specgate --version",
            code = "not_json",
        )
        val status = root.array("status").mapNotNull { diagnostic(it) }
        val doc = root.get(key) as? JsonObject
        val error = status.firstOrNull { it.severity == "error" }
        if (doc == null || error != null) {
            val d = error ?: status.firstOrNull()
            return Outcome.Failed(
                d?.message ?: "specgate answered without \"$key\".",
                fix = d?.fix,
                code = d?.code,
            )
        }
        return Outcome.Ok(body(doc), status)
    }

    private fun question(el: JsonElement): Question? {
        val o = el as? JsonObject ?: return null
        return Question(
            id = o.string("id") ?: return null,
            change = o.string("change") ?: "project",
            text = o.string("text") ?: "",
            blocks = o.array("blocks").mapNotNull { it.asStringOrNull() },
            options = o.array("options").mapNotNull { it.asStringOrNull() },
            answer = o.string("answer"),
            asked = o.string("asked"),
            file = o.string("file"),
            line = o.int("line"),
        )
    }
}

// ── Reading JSON without trusting any key to be there ───────────────────────

internal fun diagnostic(el: JsonElement): Diagnostic? {
    val o = el as? JsonObject ?: return null
    return Diagnostic(
        severity = o.string("severity") ?: "info",
        code = o.string("code") ?: "",
        message = o.string("message") ?: "",
        fix = o.string("fix"),
    )
}

internal fun JsonObject.array(key: String): List<JsonElement> = (get(key) as? JsonArray)?.toList() ?: emptyList()

internal fun JsonObject.obj(key: String): JsonObject? = get(key) as? JsonObject

internal fun JsonObject.string(key: String): String? = get(key)?.asStringOrNull()

internal fun JsonObject.int(key: String): Int? =
    get(key)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isNumber }?.asInt

internal fun JsonObject.long(key: String): Long? =
    get(key)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isNumber }?.asLong

internal fun JsonObject.double(key: String): Double? =
    get(key)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isNumber }?.asDouble?.takeIf { it.isFinite() }

internal fun JsonObject.bool(key: String): Boolean? =
    get(key)?.takeIf { it.isJsonPrimitive && it.asJsonPrimitive.isBoolean }?.asBoolean

internal fun JsonElement.asStringOrNull(): String? =
    if (isJsonPrimitive && asJsonPrimitive.isString) asString else null

internal fun parseObject(json: String): JsonObject? = try {
    JsonParser.parseString(json.trim()) as? JsonObject
} catch (e: Exception) {
    null
}

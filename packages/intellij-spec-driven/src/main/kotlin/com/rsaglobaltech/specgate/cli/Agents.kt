package com.rsaglobaltech.specgate.cli

import com.google.gson.GsonBuilder
import com.google.gson.JsonObject

/** `agents init --format skills`: the skill files written, already up to date, or kept as a person edited them. */
data class Skills(val written: List<String>, val unchanged: List<String>, val kept: List<String>) {
    val present get() = unchanged.size + kept.size
}

/** `mcp install --client jetbrains`: Air's file, and the entry the AI Assistant's settings take. */
data class AgentsConnected(val configPath: String, val aiAssistant: String)

object AgentsJson {
    /** `--format skills` lists paths; `--tool` lists `{tool, path}`: both read as paths. */
    fun skills(json: String): Outcome<Skills> = SpecgateJson.read(json, "agents") { o ->
        fun list(k: String) = o.array(k).mapNotNull { it.asStringOrNull() ?: (it as? JsonObject)?.string("path") }
        Skills(list("written"), list("unchanged") + list("skipped"), list("kept"))
    }

    /** `config get agent --json`: the harness's agent command, or null when none is set. */
    fun agent(json: String): Outcome<String?> = SpecgateJson.read(json, "config") { o -> o.string("agent") }

    /** Its answer is flat, `{installed, configPath, aiAssistant}`, with `status` when it failed. */
    fun connected(json: String): Outcome<AgentsConnected> {
        val o = parseObject(json) ?: return Outcome.Failed("specgate did not answer with JSON.", code = "not_json")
        if (o.bool("installed") == true) {
            val entry = (o.get("aiAssistant") as? JsonObject)?.let { GsonBuilder().setPrettyPrinting().create().toJson(it) } ?: ""
            return Outcome.Ok(AgentsConnected(o.string("configPath") ?: "", entry))
        }
        val d = o.array("status").mapNotNull { diagnostic(it) }.firstOrNull()
        return if (d?.code == "unsupported_client") {
            Outcome.Failed(
                "This specgate does not know JetBrains yet.",
                fix = "Update it: npm i -D @rsaglobaltech/specgate@latest",
                code = d.code,
            )
        } else {
            Outcome.Failed(d?.message ?: "specgate could not write the configuration.", fix = d?.fix, code = d?.code)
        }
    }
}

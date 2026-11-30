package com.rsaglobaltech.specgate.ui

import com.intellij.util.EnvironmentUtil
import java.io.File

/**
 * The coding agents the Harness can run, and how specgate meets each: the
 * command it runs (the shapes `specgate compat` and the studio already run,
 * CompatCommand.ts and studio-route.ts), the MCP client `specgate mcp install`
 * knows it by, and where that client writes. The model is the tool's own
 * choice: its provider, key or login stay the tool's.
 */
enum class AgentTool(
    val label: String,
    val bin: String,
    /** `specgate mcp install --client`. */
    val mcpClient: String,
    /** `specgate agents init --tool`. */
    val initTool: String,
    val installUrl: String,
    /** Suggestions; the field takes any model the tool knows. */
    val models: List<String>,
    /** Whether its runs report tokens and dollars to the harness. */
    val reportsCost: Boolean,
) {
    CLAUDE(
        "Claude Code", "claude", "claude-code", "claude", "https://code.claude.com/docs/en/setup",
        listOf("sonnet", "opus", "haiku"), reportsCost = true,
    ) {
        override fun command(model: String) =
            "claude -p${flag("--model", model)} --output-format stream-json --verbose --permission-mode acceptEdits " +
                "< {prompt_file} | specgate harness events --from claude"
    },
    CODEX(
        "Codex", "codex", "codex", "codex", "https://github.com/openai/codex",
        emptyList(), reportsCost = false,
    ) {
        override fun command(model: String) =
            "codex exec${flag("-m", model)} -s workspace-write --skip-git-repo-check - < {prompt_file}"
    },
    OPENCODE(
        "OpenCode", "opencode", "opencode", "opencode", "https://opencode.ai/docs",
        emptyList(), reportsCost = false,
    ) {
        override fun command(model: String) =
            "opencode run --standalone --auto${flag("-m", model)} -f {prompt_file} \"Follow the attached instructions exactly.\""
    };

    /** The harness command with this model; an empty model leaves the tool's own default. */
    abstract fun command(model: String): String

    /** Whether a harness command runs this tool: its first word, after any `cd …&&` or env. */
    fun runs(command: String?): Boolean =
        command != null && Regex("""(^|[\s;&|])${Regex.escape(bin)}(\s|$)""").containsMatchIn(command.substringBefore('|'))

    /** The model a command names, for the field. */
    fun modelOf(command: String?): String {
        if (command == null || !runs(command)) return ""
        val flag = if (this == CLAUDE) "--model" else "-m"
        return Regex("""\s${Regex.escape(flag)}\s+("[^"]+"|'[^']+'|\S+)""").find(command)?.groupValues?.get(1)?.trim('"', '\'') ?: ""
    }

    /** Where `mcp install` writes for this tool, and whether specgate is there. */
    fun hasSpecgate(projectRoot: File?, home: File): Boolean = try {
        when (this) {
            CLAUDE -> projectRoot?.let { jsonHas(File(it, ".mcp.json"), "mcpServers") } == true
            OPENCODE -> projectRoot?.let { jsonHas(File(it, "opencode.json"), "mcp") } == true
            CODEX -> File(home, ".codex/config.toml").takeIf { it.isFile }?.readText()?.contains("[mcp_servers.specgate]") == true
        }
    } catch (e: Exception) {
        false
    }

    /** The binary on the login shell's PATH, which is where a person's tools are. */
    fun find(): File? = (EnvironmentUtil.getValue("PATH") ?: System.getenv("PATH") ?: "")
        .split(File.pathSeparator).filter { it.isNotBlank() }
        .map { File(it, bin) }.firstOrNull { it.isFile && it.canExecute() }

    companion object {
        fun of(command: String?): AgentTool? = entries.firstOrNull { it.runs(command) }

        private fun flag(name: String, value: String) =
            value.trim().takeIf { it.isNotEmpty() }?.let { v -> " $name ${if (v.any { it.isWhitespace() }) "\"$v\"" else v}" } ?: ""

        private fun jsonHas(f: File, section: String): Boolean =
            f.isFile && (com.google.gson.JsonParser.parseString(f.readText()) as? com.google.gson.JsonObject)
                ?.getAsJsonObject(section)?.has("specgate") == true
    }
}

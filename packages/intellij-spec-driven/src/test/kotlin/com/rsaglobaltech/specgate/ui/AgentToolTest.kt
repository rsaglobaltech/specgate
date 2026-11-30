package com.rsaglobaltech.specgate.ui

import com.rsaglobaltech.specgate.cli.AgentsJson
import com.rsaglobaltech.specgate.cli.Outcome
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.nio.file.Files

/** The three agents the Connect dialog offers: their commands, and reading a command back. */
class AgentToolTest {
    @Test
    fun `each tool's harness command names the prompt file, and the model only when one is chosen`() {
        for (t in AgentTool.entries) {
            assertTrue(t.command("").contains("{prompt_file}"))
            assertTrue(t.runs(t.command("")))
        }
        assertEquals(
            "claude -p --model opus --output-format stream-json --verbose --permission-mode acceptEdits < {prompt_file} | specgate harness events --from claude",
            AgentTool.CLAUDE.command("opus"),
        )
        assertEquals("codex exec -s workspace-write --skip-git-repo-check - < {prompt_file}", AgentTool.CODEX.command(""))
        assertEquals(
            "opencode run --standalone --auto -m opencode-go/glm-5.3 -f {prompt_file} \"Follow the attached instructions exactly.\"",
            AgentTool.OPENCODE.command("opencode-go/glm-5.3"),
        )
    }

    @Test
    fun `a command is read back as its tool and model`() {
        val claude = "claude --output-format stream-json --verbose --permission-mode acceptEdits -p < {prompt_file} | specgate harness events --from claude"
        assertEquals(AgentTool.CLAUDE, AgentTool.of(claude))
        assertEquals("", AgentTool.CLAUDE.modelOf(claude))
        assertEquals("opencode-go/glm-5.3", AgentTool.OPENCODE.modelOf(AgentTool.OPENCODE.command("opencode-go/glm-5.3")))
        assertEquals("gpt-5.6", AgentTool.CODEX.modelOf(AgentTool.CODEX.command("gpt-5.6")))
        // `specgate harness events` after the pipe is not the tool; a script of one's own is none of them.
        assertNull(AgentTool.of("./my-agent.sh {prompt_file}"))
        assertNull(AgentTool.of(null))
    }

    @Test
    fun `specgate is connected where mcp install writes for each tool`() {
        val project = Files.createTempDirectory("proj").toFile()
        val home = Files.createTempDirectory("home").toFile()
        try {
            for (t in AgentTool.entries) assertFalse(t.hasSpecgate(project, home))
            project.resolve(".mcp.json").writeText("""{"mcpServers":{"specgate":{"command":"npx"}}}""")
            project.resolve("opencode.json").writeText("""{"mcp":{"specgate":{"type":"local"}}}""")
            home.resolve(".codex").mkdirs()
            home.resolve(".codex/config.toml").writeText("[mcp_servers.specgate]\ncommand = \"npx\"\n")
            for (t in AgentTool.entries) assertTrue(t.name, t.hasSpecgate(project, home))
        } finally {
            project.deleteRecursively()
            home.deleteRecursively()
        }
    }

    @Test
    fun `agents init --tool lists files as objects, read as paths`() {
        val s = (AgentsJson.skills(
            """{"agents":{"tools":["claude"],"dryRun":true,"written":[{"tool":"claude","path":".claude/commands/specgate/apply.md"}],
               "skipped":[{"tool":"claude","path":"AGENTS.md","reason":"has the specgate block"}]},"status":[]}""",
        ) as Outcome.Ok).value
        assertEquals(listOf(".claude/commands/specgate/apply.md"), s.written)
        assertEquals(1, s.present)
    }
}

package com.rsaglobaltech.specgate.cli

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** What `agents init --format skills --json` and `mcp install --client jetbrains --json` print (REQ-826). */
class AgentsJsonTest {
    @Test
    fun `a dry run lists the skills still to write`() {
        val s = (AgentsJson.skills(
            """{"agents":{"format":"skills","dirs":[".agents/skills"],"dryRun":true,
               "written":[".agents/skills/specgate-apply/SKILL.md"],
               "unchanged":[".agents/skills/specgate-check/SKILL.md"],"kept":[".agents/skills/specgate-new/SKILL.md"]},"status":[]}""",
        ) as Outcome.Ok).value
        assertEquals(1, s.written.size)
        assertEquals(2, s.present)
    }

    @Test
    fun `connected carries Air's file and the AI Assistant's entry`() {
        val c = (AgentsJson.connected(
            """{"installed":true,"client":"jetbrains","configPath":"/Users/x/.jetbrains/mcp/mcp.json","global":true,
               "aiAssistant":{"mcpServers":{"specgate":{"command":"npx","args":["-y","@rsaglobaltech/specgate@latest","mcp","serve"]}}}}""",
        ) as Outcome.Ok).value
        assertEquals("/Users/x/.jetbrains/mcp/mcp.json", c.configPath)
        assertTrue(c.aiAssistant.contains("\"specgate\""))
    }

    @Test
    fun `an older specgate that does not know jetbrains says to update`() {
        val f = AgentsJson.connected(
            """{"installed":false,"status":[{"code":"unsupported_client","message":"Client 'jetbrains' is not supported yet.","severity":"error","fix":"Use claude, cursor, opencode or codex"}]}""",
        ) as Outcome.Failed
        assertTrue(f.fix!!.contains("npm i -D @rsaglobaltech/specgate@latest"))
    }
}

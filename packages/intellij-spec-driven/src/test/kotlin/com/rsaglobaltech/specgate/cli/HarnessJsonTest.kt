package com.rsaglobaltech.specgate.cli

import com.rsaglobaltech.specgate.ui.Timeline
import com.rsaglobaltech.specgate.ui.TimelineItem
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Streams `harness run --format jsonl` printed (1.7.0) with a stand-in agent, in tests/resources/cli. */
class HarnessJsonTest {
    private fun events(name: String) =
        javaClass.getResource("/cli/$name.jsonl")!!.readText().lines().filter { it.isNotBlank() }.mapNotNull(HarnessJson::parse)

    @Test
    fun `a green run streams its attempt, the agent, each gate stage and its result`() {
        val e = events("harness-pass")
        assertEquals(listOf("REQ-003"), (e.first() as HarnessEvent.RunStart).queue)
        assertTrue(e.any { it is HarnessEvent.Output && it.text.contains("wrote the test") })
        val gates = e.filterIsInstance<HarnessEvent.Gate>()
        assertEquals(listOf("validate --strict", "test command: npm test"), gates.map { it.stage })
        assertEquals(2, gates[1].pass)
        val end = e.last() as HarnessEvent.RunEnd
        assertEquals("pass", end.results.single().result)
        assertEquals("harness/REQ-003", end.results.single().branch)
    }

    @Test
    fun `a red run says why and keeps the work`() {
        val r = (events("harness-fail").last() as HarnessEvent.RunEnd).results.single()
        assertEquals("fail", r.result)
        assertTrue(r.workPreserved)
        assertTrue(r.error!!.startsWith("You produced no files"))
    }

    @Test
    fun `a refused run carries its diagnostic and no result`() {
        val end = HarnessJson.parse(
            """{"t":1,"type":"run-end","report":null,"status":[{"severity":"error","code":"harness_agent_unavailable","message":"no agent","fix":"specgate harness doctor"}]}""",
        ) as HarnessEvent.RunEnd
        assertTrue(end.results.isEmpty())
        assertEquals("harness_agent_unavailable", end.problems.single().code)
        assertEquals("The run did not start", Timeline.describe(end)!!.text)
    }

    @Test
    fun `an unknown event is kept, not dropped, and a broken line is skipped`() {
        assertEquals(HarnessEvent.Other("sandbox"), HarnessJson.parse("""{"t":1,"type":"sandbox","hosts":[]}"""))
        assertEquals(null, HarnessJson.parse("not json"))
    }

    @Test
    fun `the timeline reads each event in words, without the agent's output`() {
        val lines = events("harness-pass").mapNotNull(Timeline::describe)
        assertEquals(TimelineItem.Tone.START, lines.first().tone)
        assertTrue(lines.any { it.text == "Gate · test command: npm test" && it.aside!!.startsWith("2 passed") })
        assertEquals("REQ-003 passed the gate", lines.first { it.tone == TimelineItem.Tone.PASS }.text)
        assertEquals("Run finished", lines.last().text)
    }

    @Test
    fun `the form's run asks for a stream, one requirement and the agent when given`() {
        assertEquals(
            listOf("harness", "run", "--req", "REQ-3", "--agent", "claude -p < {prompt_file}", "--max-attempts", "2", "--allow-dirty", "--project-dir", "/r", "--format", "jsonl"),
            HarnessJson.runArgs(listOf("REQ-3"), "claude -p < {prompt_file}", 2, true, "/r"),
        )
        assertEquals(
            listOf("harness", "run", "--max-attempts", "3", "--project-dir", "/r", "--format", "jsonl"),
            HarnessJson.runArgs(emptyList(), " ", 3, false, "/r"),
        )
    }

    @Test
    fun `the doctor says which agent's credential sbx holds for the sandboxes`() {
        val json = """{"doctor":{"agents":[
            {"agent":"codex exec -","program":"codex","installed":true,"answered":null,"reason":null,"fix":null,"credential":{"provider":"openai","held":true}},
            {"agent":"claude -p","program":"claude","installed":true,"answered":false,"reason":"sbx holds no anthropic credential","fix":"sbx secret set anthropic","credential":{"provider":"anthropic","held":false}},
            {"agent":"node a.js","program":"node","installed":true,"answered":null,"reason":null,"fix":null}
        ]},"status":[]}"""
        val agents = (HarnessJson.doctor(json) as Outcome.Ok).value
        assertEquals(SandboxCredential("openai", true), agents[0].credential)
        assertEquals(SandboxCredential("anthropic", false), agents[1].credential)
        assertEquals(null, agents[2].credential)
    }

    @Test
    fun `a step names its file or command and what it did`() {
        fun note(json: String) = (HarnessJson.parse(json) as HarnessEvent.Note).text
        assertEquals("Read features/orders/REQ-008.feature",
            note("""{"type":"step","req":"REQ-008","attempt":1,"kind":"read","tool":"Read","target":"features/orders/REQ-008.feature","result":"ok"}"""))
        assertEquals("Edit test/orders.test.js +9 −1",
            note("""{"type":"step","req":"REQ-008","attempt":1,"kind":"edit","tool":"Edit","target":"test/orders.test.js","result":"ok","added":9,"removed":1}"""))
        assertEquals("Bash npm test · 3 passed, 1 failed · failed",
            note("""{"type":"step","req":"REQ-008","attempt":1,"kind":"test","tool":"Bash","target":"npm test","result":"error","pass":3,"fail":1}"""))
        assertEquals("I'll write the test first.", note("""{"type":"message","req":"REQ-008","attempt":1,"text":"I'll write the test first."}"""))
    }
}

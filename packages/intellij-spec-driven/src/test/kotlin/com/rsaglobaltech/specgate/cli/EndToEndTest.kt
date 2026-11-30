package com.rsaglobaltech.specgate.cli

import com.intellij.testFramework.fixtures.BasePlatformTestCase
import java.io.File
import java.nio.file.Files
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * The whole flow the tabs drive, against the repository's own build of the
 * CLI (`dist/`) on a copy of the demo project in tests/resources/shop:
 * status, the harness with a stand-in agent, apply, archive, the gate and
 * propose. Skipped without a build, node or git, as RealCliTest is.
 */
class EndToEndTest : BasePlatformTestCase() {
    private val dist = File("../../dist/bin/specgate.js").absoluteFile.normalize()

    private fun onPath(tool: String) =
        (System.getenv("PATH") ?: "").split(File.pathSeparatorChar).any { File(it, tool).canExecute() }

    private fun runnable() = dist.isFile && onPath("node") && onPath("git") && !System.getProperty("os.name").startsWith("Windows")

    private fun sh(dir: File, vararg cmd: String) {
        val p = ProcessBuilder(*cmd).directory(dir).redirectErrorStream(true).start()
        val out = p.inputStream.bufferedReader().readText()
        assertEquals("${cmd.joinToString(" ")}: $out", 0, p.waitFor())
    }

    private fun project(): File {
        val dir = Files.createTempDirectory("specgate-shop").toFile()
        File(javaClass.getResource("/shop")!!.toURI()).copyRecursively(dir)
        sh(dir, "git", "init", "-q", "-b", "main")
        // The harness commits in it: a CI runner has no identity of its own.
        sh(dir, "git", "config", "user.email", "t@t")
        sh(dir, "git", "config", "user.name", "t")
        sh(dir, "git", "-c", "user.email=t@t", "-c", "user.name=t", "add", "-A")
        sh(dir, "git", "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "shop")
        return dir
    }

    private fun shim(): File = File(Files.createTempDirectory("bin").toFile(), "specgate").apply {
        writeText("#!/bin/sh\nexec node '${dist.path}' \"$@\"\n")
        setExecutable(true)
    }

    /** The value, or a failure that says what the CLI said. */
    private fun <T> ok(o: Outcome<T>): T = when (o) {
        is Outcome.Ok -> o.value
        is Outcome.Failed -> throw AssertionError("${o.code}: ${o.message} (fix: ${o.fix})")
    }

    fun testStatusHarnessApplyArchiveGateAndPropose() {
        if (!runnable()) return // needs npm run build at the repository root, node and git
        val dir = project()
        val exe = shim()
        val cli = SpecgateCli(ProcessRunner(exe, dir), dir.path)

        // Requirements tab: REQ-003 needs a test and code.
        val status = ok(cli.status())
        assertEquals("NEEDS_EVERYTHING", status.requirements.first { it.id == "REQ-003" }.category)
        assertEquals("add-cart", status.requirements.first { it.id == "REQ-003" }.change)

        // Apply before a test names it: refused, with the CLI's fix.
        assertEquals("apply_no_test", (cli.apply("REQ-003") as Outcome.Failed).code)

        // Harness tab: the stand-in agent writes the test and the code; the gate passes on its branch.
        val agent = File(javaClass.getResource("/agent-ok.sh")!!.toURI()).apply { setExecutable(true) }
        val events = mutableListOf<HarnessEvent>()
        val done = CountDownLatch(1)
        var exit = -1
        val stderr = StringBuffer()
        HarnessProcess(
            exe, dir,
            HarnessJson.runArgs(listOf("REQ-003"), "${agent.path} {prompt_file}", 2, false, dir.path) + listOf("--setup-cmd", "none"),
            onEvent = { synchronized(events) { events += it } },
            onStderr = { stderr.append(it).append('\n') },
            onExit = { exit = it; done.countDown() },
        ).start()
        assertTrue("the harness did not finish", done.await(3, TimeUnit.MINUTES))
        val end = synchronized(events) { events.last() } as HarnessEvent.RunEnd
        assertEquals("${end.problems} ${end.results} stderr: ${stderr.toString().takeLast(3000)}", 0, exit)
        assertEquals("pass", end.results.single().result)
        assertTrue(events.any { it is HarnessEvent.Output && it.text.contains("wrote the test") })

        // Merge the branch as a reviewer would, then Apply marks it Implemented.
        sh(dir, "git", "-c", "user.email=t@t", "-c", "user.name=t", "merge", "-q", "--no-edit", "harness/REQ-003")
        assertEquals(Applied("REQ-003", "Implemented"), ok(cli.apply("REQ-003")))

        // Changes tab: the preview, then the archive.
        val dry = ok(cli.archive("add-cart", dryRun = true))
        assertTrue(dry.dryRun)
        assertEquals(2, dry.added)
        val archived = ok(cli.archive("add-cart", dryRun = false))
        assertTrue(File(dir, archived.writes.first { it.endsWith("spec.md") }).isFile)
        assertTrue(ok(cli.changes()).open.isEmpty())

        // Gate tab: the whole gate passes, and check --last remembers it.
        val gate = ok(cli.check())
        assertTrue(gate.problems.toString(), gate.passed)
        assertTrue(ok(cli.lastCheck())!!.passed)

        // New Change: propose opens the next one.
        val proposed = ok(cli.propose("add-payments", "enhancement", null))
        assertEquals("add-payments", proposed.id)
        assertEquals(listOf("add-payments"), ok(cli.changes()).open.map { it.id })
    }
}

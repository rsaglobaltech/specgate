package com.rsaglobaltech.specgate.cli

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.nio.file.Files

/**
 * Answers and reviews a question with the repository's own build of the CLI
 * (`dist/`, after `npm run build`), through the same runner the IDE uses.
 * Skipped where there is no build or no Node, as in the plugin's CI job.
 */
class RealCliTest {
    private val dist = File("../../dist/bin/specgate.js").absoluteFile.normalize()

    private fun nodeOnPath(): Boolean =
        (System.getenv("PATH") ?: "").split(File.pathSeparatorChar).any { File(it, "node").canExecute() }

    private fun shim(dir: File): File = File(dir, "specgate").apply {
        writeText("#!/bin/sh\nexec node '${dist.path}' \"$@\"\n")
        setExecutable(true)
    }

    private fun project(): File {
        val dir = Files.createTempDirectory("specgate-plugin").toFile()
        File(javaClass.getResource("/project")!!.toURI()).copyRecursively(dir)
        return dir
    }

    @Test
    fun `answer then review, as the buttons do, through the real CLI`() {
        assumeTrue("needs npm run build at the repository root", dist.isFile)
        assumeTrue("needs node on PATH", nodeOnPath())
        assumeTrue("the shim is a shell script", !System.getProperty("os.name").startsWith("Windows"))
        val dir = project()
        val cli = SpecgateCli(ProcessRunner(shim(Files.createTempDirectory("bin").toFile()), dir), dir.path)

        val before = (cli.questions() as Outcome.Ok).value
        assertEquals(listOf("Q1"), before.open.map { it.id })
        assertEquals(listOf("EUR", "USD"), before.open[0].options)

        val answered = (cli.answer("Q1", "EUR, con dos decimales", "orders") as Outcome.Ok).value
        assertEquals(listOf("REQ-001"), answered.revise)
        val questionsMd = File(dir, "docs/specs/changes/orders/questions.md").readText()
        assertTrue(questionsMd, questionsMd.contains("EUR, con dos decimales"))

        val after = (cli.questions() as Outcome.Ok).value
        assertTrue(after.open.isEmpty())
        assertEquals(listOf("Q2", "Q1"), after.answered.map { it.id }.sortedDescending())

        val reviewed = (cli.reviewed("Q1", "orders") as Outcome.Ok).value
        assertEquals(listOf(answered.assumption), reviewed)
        assertEquals(listOf("Q2"), (cli.questions() as Outcome.Ok).value.answered.map { it.id })

        val refused = cli.answer("Q9", "x", null) as Outcome.Failed
        assertEquals("question_not_found", refused.code)
    }
}

package com.rsaglobaltech.specgate.ui

import com.intellij.testFramework.fixtures.BasePlatformTestCase
import com.intellij.util.ui.UIUtil
import com.rsaglobaltech.specgate.cli.Next
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.ProjectStatus
import com.rsaglobaltech.specgate.cli.Question
import com.rsaglobaltech.specgate.cli.Requirement
import com.rsaglobaltech.specgate.cli.Questions
import com.rsaglobaltech.specgate.cli.WaitingRequirement
import java.awt.Component
import java.awt.Container
import java.awt.image.BufferedImage
import java.io.File
import javax.imageio.ImageIO

/**
 * Paints the tool window, one item selected at a time, into
 * build/snapshots (one PNG each) at a side window's width: the way to see the layout
 * without starting an IDE. Fails if a component paints outside the panel.
 */
class PanelSnapshotTest : BasePlatformTestCase() {
    private val questions = Questions(
        open = listOf(
            Question(
                "Q1", "orders", "¿Qué moneda usamos para los precios, y con cuántos decimales se muestran en la factura?",
                listOf("REQ-001", "REQ-002"), listOf("EUR", "USD", "La del país del cliente"), null, "build",
                "docs/specs/changes/orders/questions.md", 5,
            ),
            Question("Q3", "project", "¿Quién aprueba un reembolso?", emptyList(), emptyList(), null, "draft", "docs/specs/questions.md", 4),
        ),
        answered = listOf(
            Question(
                "Q2", "orders", "¿IVA incluido en el precio?", listOf("REQ-001"), emptyList(),
                "Sí, el precio que ve el cliente siempre incluye el IVA de su país", "build",
                "docs/specs/changes/orders/questions.md", 6,
            ),
        ),
        waiting = listOf(WaitingRequirement("REQ-007", "Cancelar un pedido ya enviado")),
    )

    fun testPaintsEveryKindOfItem() {
        val panel = QuestionsPanel(project) {}
        panel.fill(questions)
        val out = File("build/snapshots").apply { mkdirs() }
        val items = (0 until panel.list.model.size).filter { panel.list.model.getElementAt(it) !is Row.Header }
        for (i in items) {
            panel.list.selectedIndex = i
            val image = paint(panel, 420, 900)
            val name = panel.list.model.getElementAt(i).key.replace(':', '-')
            ImageIO.write(image, "png", File(out, "$name.png"))
            assertNoneOutside(panel)
        }
    }

    private val status = ProjectStatus(
        total = 7,
        pending = 5,
        requirements = listOf(
            Requirement("REQ-001", "Preserve existing behaviour", "DONE", "", null, null),
            Requirement("REQ-002", "Add an item to the cart", "DONE", "", "add-cart", "add-cart"),
            Requirement("REQ-003", "Cart total, with the taxes of the customer's country", "NEEDS_STATUS_UPDATE", "its status", "add-cart", "add-cart"),
            Requirement("REQ-004", "Remove an item", "NEEDS_TEST", "its test", "add-cart", "add-cart"),
            Requirement("REQ-005", "Pay by card", "NEEDS_EVERYTHING", "a test and code", "payments", "add-payments"),
            Requirement("REQ-006", "Refund a payment", "WAITING_FOR_ANSWER", "an answer", "payments", "add-payments"),
            Requirement("REQ-007", "Receipt by email", "NEEDS_IMPLEMENTATION", "its code", "payments", "add-payments"),
        ),
        next = Next("specgate apply REQ-003", listOf("apply", "REQ-003"), false),
    )

    fun testPaintsTheRequirements() {
        val panel = RequirementsPanel(project) {}
        panel.fill(status)
        val out = File("build/snapshots").apply { mkdirs() }
        for (id in listOf("REQ-003", "REQ-006", "REQ-002", "REQ-005")) {
            panel.select(id)
            ImageIO.write(paint(panel, 420, 900), "png", File(out, "requirements-$id.png"))
            assertNoneOutside(panel)
        }
    }

    fun testPaintsTheChanges() {
        val panel = ChangesPanel(project) {}
        val reqs = listOf(
            Requirement("REQ-002", "Add an item to the cart", "DONE", "", "add-cart", "add-cart"),
            Requirement("REQ-003", "Cart total", "DONE", "", "add-cart", "add-cart"),
        ) + status.requirements.filter { it.change == "add-payments" }
        val changes = com.rsaglobaltech.specgate.cli.Changes(
            listOf(
                com.rsaglobaltech.specgate.cli.Change("add-cart", "in-progress", "enhancement", "lite", 2, 4, 1),
                com.rsaglobaltech.specgate.cli.Change("add-payments", "in-progress", null, "lite", 0, 3, 1),
            ),
            archived = 3,
        )
        val out = File("build/snapshots").apply { mkdirs() }
        panel.fill(changes, reqs)
        for (i in 0..1) {
            panel.list.selectedIndex = i
            ImageIO.write(paint(panel, 420, 900), "png", File(out, "changes-${changes.open[i].id}.png"))
            assertNoneOutside(panel)
        }
        val dry = com.rsaglobaltech.specgate.cli.ProjectJson.archived(javaClass.getResource("/cli/archive-dry.json")!!.readText())
        panel.previews["add-cart"] = (dry as com.rsaglobaltech.specgate.cli.Outcome.Ok).value
        panel.list.selectedIndex = 1
        panel.list.selectedIndex = 0
        ImageIO.write(paint(panel, 420, 900), "png", File(out, "changes-preview.png"))
        assertNoneOutside(panel)
    }

    fun testPaintsTheGate() {
        val panel = GatePanel(project) {}
        val out = File("build/snapshots").apply { mkdirs() }
        val failed = com.rsaglobaltech.specgate.cli.ProjectJson.check(
            javaClass.getResource("/cli/check-failed.json")!!.readText(),
            "TAP version 13\nnot ok 2 - REQ-003 total\n  ---\n  expected: 12\n  actual: undefined\n  ...",
        ) as com.rsaglobaltech.specgate.cli.Outcome.Ok
        panel.fill(failed.value.copy(ranAt = "2026-11-29T11:52:36Z", branch = "main"))
        ImageIO.write(paint(panel, 420, 900), "png", File(out, "gate-failed.png"))
        assertNoneOutside(panel)
        val passed = com.rsaglobaltech.specgate.cli.ProjectJson.lastCheck(javaClass.getResource("/cli/check-last.json")!!.readText())
            as com.rsaglobaltech.specgate.cli.Outcome.Ok
        panel.fill(passed.value)
        ImageIO.write(paint(panel, 420, 900), "png", File(out, "gate-passed.png"))
        assertNoneOutside(panel)
    }

    fun testPaintsAHarnessRun() {
        val out = File("build/snapshots").apply { mkdirs() }
        for (name in listOf("harness-pass", "harness-fail", "harness-cost", "harness-gate-fail", "harness-agent-missing", "harness-dirty")) {
            val panel = HarnessPanel(project) {}
            panel.prepare("REQ-003")
            javaClass.getResource("/cli/$name.jsonl")!!.readText().lines()
                .mapNotNull(com.rsaglobaltech.specgate.cli.HarnessJson::parse)
                .forEach(panel::onEvent)
            ImageIO.write(paint(panel, 420, 1000), "png", File(out, "$name.png"))
            assertNoneOutside(panel)
            com.intellij.openapi.util.Disposer.dispose(panel)
        }
    }

    /** Claude's stream goes to the timeline, not stdout: the console still shows what the agent does. */
    fun testTheConsoleShowsEachStepOfAStreamedAgent() {
        val panel = HarnessPanel(project) {}
        panel.prepare("REQ-008")
        listOf(
            """{"type":"message","req":"REQ-008","attempt":1,"text":"I'll write the failing test first."}""",
            """{"type":"step","req":"REQ-008","attempt":1,"kind":"write","tool":"Write","target":"src/orders.js","result":"ok","added":8}""",
            """{"type":"step","req":"REQ-008","attempt":1,"kind":"test","tool":"Bash","target":"npm test","result":"ok","pass":4,"fail":0}""",
        ).mapNotNull(com.rsaglobaltech.specgate.cli.HarnessJson::parse).forEach(panel::onEvent)
        assertEquals("I'll write the failing test first.\n› Write src/orders.js +8\n› Bash npm test · 4 passed\n", panel.consoleText())
        com.intellij.openapi.util.Disposer.dispose(panel)
    }

    /** The form a question's icon, or Alt+Enter, opens on its row in questions.md or assumptions.md. */
    fun testPaintsTheInlineForms() {
        val out = File("build/snapshots").apply { mkdirs() }
        for (row in listOf(Row.Open(questions.open[0]), Row.Answered(questions.answered[0]))) {
            val c = InlineAnswer.content(project, row) {}!!
            val size = c.preferredSize
            ImageIO.write(paint(c as Container, maxOf(size.width, 380), size.height + 10), "png", File(out, "inline-${row.key.substringBefore(':')}.png"))
            assertNoneOutside(c)
        }
    }

    private fun paint(c: Container, w: Int, h: Int): BufferedImage {
        c.setSize(w, h)
        layout(c)
        layout(c) // text that wraps changes its height once its width is known
        val image = UIUtil.createImage(c, w, h, BufferedImage.TYPE_INT_ARGB)
        val g = image.createGraphics()
        c.printAll(g)
        g.dispose()
        return image
    }

    private fun layout(c: Component) {
        if (c is Container) {
            c.doLayout()
            c.components.forEach(::layout)
        }
    }

    private fun assertNoneOutside(c: Container) {
        for (child in c.components) {
            if (!child.isVisible) continue
            assertTrue(
                "${child.javaClass.simpleName} at ${child.bounds} runs past ${c.javaClass.simpleName} ${c.width}px wide",
                child.x + child.width <= c.width + 1 || c is javax.swing.JViewport,
            )
            if (child is Container) assertNoneOutside(child)
        }
    }

    /**
     * In the IDE the store has usually loaded before the tool window opens, so
     * each panel fills itself while it is constructed. Two bugs lived there: the
     * factory titled a tab before its Content existed, and the Changes list lost
     * its requirements to an initializer that ran after init.
     */
    fun testOpensWithTheStoreAlreadyLoaded() {
        val reqs = listOf(
            Requirement("REQ-002", "Add an item to the cart", "DONE", "", "add-cart", "add-cart"),
            Requirement("REQ-003", "Cart total", "TEST", "a test and code", "add-cart", "add-cart"),
        )
        val changes = com.rsaglobaltech.specgate.cli.Changes(
            listOf(com.rsaglobaltech.specgate.cli.Change("add-cart", "in-progress", null, "lite", 1, 4, 1)),
            archived = 0,
        )
        ProjectStore.of(project).seed(
            Snapshot(
                Outcome.Ok(questions),
                Outcome.Ok(ProjectStatus(2, 1, reqs, null)),
                Outcome.Ok(changes),
                Outcome.Ok(null),
            ),
        )

        val window = com.intellij.toolWindow.ToolWindowHeadlessManagerImpl.MockToolWindow(project)
        SpecgateToolWindowFactory().createToolWindowContent(project, window)
        val titles = window.contentManager.contents.map { it.displayName }
        assertEquals(listOf("Requirements 1/2", "Changes (1)", "Questions (4)", "Gate", "Harness", "Branches"), titles)

        val panel = window.contentManager.contents[1].component as ChangesPanel
        val row = panel.list.cellRenderer.getListCellRendererComponent(panel.list, panel.list.model.getElementAt(0), 0, false, false)
        assertTrue(row.toString(), (row as com.intellij.ui.SimpleColoredComponent).getCharSequence(false).contains("1/2 delivered"))
    }

    /** The Branches tab over a stand-in for git: a branch to merge, a failed one, a merged one; then a merge stopped on conflicts. */
    fun testPaintsTheBranches() {
        val now = System.currentTimeMillis() / 1000
        val ready = com.rsaglobaltech.specgate.git.HarnessBranch(
            "harness/REQ-003", "REQ-003", com.rsaglobaltech.specgate.git.Verdict.PASSED,
            listOf(
                com.rsaglobaltech.specgate.git.Commit("1f0afa5e2", "feat(REQ-003): implement via specgate harness", "Full Stack Engineer | Oracle Certified Java Programmer", now - 120),
                com.rsaglobaltech.specgate.git.Commit("7b02d9100", "test(REQ-003): the cart's total is the sum of its prices", "specgate", now - 180),
            ),
            listOf(
                com.rsaglobaltech.specgate.git.FileStat("src/cart.js", 1, 0),
                com.rsaglobaltech.specgate.git.FileStat("test/cart.test.js", 6, 0),
                com.rsaglobaltech.specgate.git.FileStat("docs/specs/changes/add-cart/tasks.md", 1, 1),
                // What overflowed the side window in a real run: a prompt file the harness commits.
                com.rsaglobaltech.specgate.git.FileStat(".specops/harness-prompts/REQ-003-2026-11-29T14-16-36-096Z-attempt-1-agent.md", 103, 0),
            ),
            merged = false,
        )
        val failed = com.rsaglobaltech.specgate.git.HarnessBranch(
            "harness/REQ-004", "REQ-004", com.rsaglobaltech.specgate.git.Verdict.FAILED,
            listOf(com.rsaglobaltech.specgate.git.Commit("d2ab34d00", "chore(REQ-004): attempt FAILED the gate — do not merge as is", "specgate", now - 600)),
            listOf(com.rsaglobaltech.specgate.git.FileStat("src/cart.js", 1, 0)),
            merged = false,
        )
        val merged = com.rsaglobaltech.specgate.git.HarnessBranch(
            "harness/REQ-002", "REQ-002", com.rsaglobaltech.specgate.git.Verdict.PASSED, emptyList(), emptyList(), merged = true,
        )
        val git = FakeGit()
        val panel = BranchesPanel(project, git) {}
        val out = File("build/snapshots").apply { mkdirs() }
        panel.fill(Outcome.Ok(com.rsaglobaltech.specgate.git.Branches("main", false, emptyList(), listOf(merged, failed, ready))))
        assertEquals(listOf("REQ-003", "REQ-004", "REQ-002"), (0 until panel.list.model.size).map { panel.list.model.getElementAt(it).requirement })
        for (i in 0..2) {
            panel.list.selectedIndex = i
            ImageIO.write(paint(panel, 420, 1000), "png", File(out, "branches-${panel.list.selectedValue.requirement}.png"))
            assertNoneOutside(panel)
        }
        panel.fill(Outcome.Ok(com.rsaglobaltech.specgate.git.Branches("main", true, listOf("src/cart.js"), listOf(ready))))
        ImageIO.write(paint(panel, 420, 1000), "png", File(out, "branches-conflict.png"))
        assertNoneOutside(panel)
        panel.fill(Outcome.Ok(com.rsaglobaltech.specgate.git.Branches("main", false, emptyList(), emptyList())))
        ImageIO.write(paint(panel, 420, 600), "png", File(out, "branches-empty.png"))
        com.intellij.openapi.util.Disposer.dispose(panel)
    }

    private class FakeGit : com.rsaglobaltech.specgate.git.HarnessGit {
        override fun branches(): Outcome<com.rsaglobaltech.specgate.git.Branches> = Outcome.Failed("not a repository")
        override fun head(): String? = null
        override fun merge(branch: String) = Unit
        override fun abortMerge(): Outcome<Unit> = Outcome.Ok(Unit)
        override fun undoMerge(to: String): Outcome<Unit> = Outcome.Ok(Unit)
        override fun deleteBranch(branch: String) = Unit
        override fun showLog(branch: String) = Unit
        override fun compare(branch: String) = Unit
        override fun showFileDiff(branch: String, path: String) = Unit
        override fun resolveConflicts(from: javax.swing.JComponent) = Unit
        override fun onChange(parent: com.intellij.openapi.Disposable, listener: () -> Unit) = Unit
    }
}

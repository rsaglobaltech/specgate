package com.rsaglobaltech.specgate.ui

import com.intellij.notification.NotificationType
import com.intellij.openapi.Disposable
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.fileEditor.FileDocumentManager
import com.intellij.openapi.ide.CopyPasteManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.ComboBox
import com.intellij.openapi.ui.SimpleToolWindowPanel
import com.intellij.ui.ColoredListCellRenderer
import com.intellij.ui.JBSplitter
import com.intellij.ui.ScrollPaneFactory
import com.intellij.ui.SimpleTextAttributes
import com.intellij.ui.components.JBCheckBox
import com.intellij.ui.components.JBList
import com.intellij.ui.components.JBTextArea
import com.intellij.ui.components.JBTextField
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.MAX_LINE_LENGTH_WORD_WRAP
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.UIUtil
import com.rsaglobaltech.specgate.cli.HarnessEvent
import com.rsaglobaltech.specgate.cli.HarnessJson
import com.rsaglobaltech.specgate.cli.HarnessProcess
import com.rsaglobaltech.specgate.cli.AgentCheck
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.RequirementResult
import com.rsaglobaltech.specgate.cli.Spend
import com.rsaglobaltech.specgate.ui.TimelineItem.Tone
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import java.awt.BorderLayout
import java.awt.datatransfer.StringSelection
import javax.swing.DefaultListModel
import javax.swing.JComponent
import javax.swing.JList
import javax.swing.JPanel
import javax.swing.JSpinner
import javax.swing.SpinnerNumberModel

/**
 * The harness from the IDE: pick a requirement, start `specgate harness run
 * --format jsonl`, and follow it as it goes — each attempt, the agent, every
 * gate stage — with the agent's own output below. Stop after the current
 * requirement, or now. The result says where the work is: a branch to review.
 */
class HarnessPanel(
    private val project: Project,
    private val onTitle: (String) -> Unit,
) : SimpleToolWindowPanel(true, true), Disposable {
    private val settings = SpecgateSettings.of(project)
    private val store = ProjectStore.of(project)
    private val commands = Commands(project)

    private val requirement = ComboBox<String>()
    private val agent = JBTextField(settings.harnessAgent).apply {
        emptyText.text = "From harness.config.yaml"
        font = monoFont()
    }
    private val attempts = JSpinner(SpinnerNumberModel(settings.harnessMaxAttempts, 1, 10, 1))
    private val allowDirty = JBCheckBox("Allow uncommitted files", settings.harnessAllowDirty).apply { isOpaque = false }

    private val timeline = DefaultListModel<TimelineItem>()
    internal val timelineList = JBList(timeline)
    private val console = JBTextArea().apply {
        isEditable = false
        font = consoleFont()
        emptyText.text = "The agent's output shows here as it writes it."
        border = JBUI.Borders.empty(6, 10)
    }
    private val form = JPanel(BorderLayout()).apply { border = JBUI.Borders.empty(10, 12, 8, 12) }
    private val outcome = JPanel(BorderLayout()).apply { border = JBUI.Borders.empty(0, 12, 8, 12) }

    private var process: HarnessProcess? = null
    private var stopping = false
    private var results = listOf<RequirementResult>()
    private val stderr = StringBuilder()

    /** The timeline line of the agent at work, which its live usage updates. */
    private var working: Int? = null
    /** What the run's agents reported spending, attempt by attempt. */
    private var spent = Spend.NONE
    private var lastEnd: HarnessEvent.RunEnd? = null
    private var agents: Outcome<List<AgentCheck>>? = null
    private var checking = false

    init {
        timelineList.cellRenderer = Renderer()
        timelineList.emptyText.text = "Start a run to follow it here."
        setContent(JPanel(BorderLayout()).apply {
            add(JPanel(BorderLayout()).apply {
                add(form, BorderLayout.NORTH)
                add(outcome, BorderLayout.SOUTH)
            }, BorderLayout.NORTH)
            add(
                JBSplitter(true, "Specgate.harness.split", 0.5f).apply {
                    firstComponent = ScrollPaneFactory.createScrollPane(timelineList, true)
                    secondComponent = ScrollPaneFactory.createScrollPane(console, true)
                },
                BorderLayout.CENTER,
            )
        })
        project.messageBus.connect(this).subscribe(ProjectStore.TOPIC, object : ProjectStore.Listener {
            override fun changed() = refreshRequirements()
        })
        refreshRequirements()
        renderForm()
    }

    /** From a requirement's Implement button. */
    fun prepare(id: String) {
        refreshRequirements()
        if ((0 until requirement.itemCount).none { requirement.getItemAt(it) == id }) requirement.addItem(id)
        requirement.selectedItem = id
    }

    private fun refreshRequirements() {
        val keep = requirement.selectedItem as String?
        val pending = store.status?.requirements
            ?.filter { Kind.of(it) != Kind.DONE && Kind.of(it) != Kind.WAITING }
            ?.map { it.id } ?: emptyList()
        requirement.removeAllItems()
        (pending + ALL).forEach(requirement::addItem)
        requirement.selectedItem = keep?.takeIf { it in pending || it == ALL } ?: pending.firstOrNull() ?: ALL
    }

    private val running get() = process?.isRunning == true

    private fun renderForm() {
        onTitle(if (running) "Harness …" else "Harness")
        requirement.isEnabled = !running
        agent.isEnabled = !running
        attempts.isEnabled = !running
        allowDirty.isEnabled = !running
        form.removeAll()
        form.add(
            card(if (running) Palette.brand else null) {
                row {
                    icon(SpecgateIcons.Run).gap(RightGap.SMALL)
                    label(if (running) "Implementing…" else "Implement with your agent")
                        .applyToComponent { font = JBFont.h3().asBold(); if (running) foreground = Palette.brand }
                        .resizableColumn()
                    if (running) Money.cost(spent)?.let { c ->
                        label("$c so far").applyToComponent { foreground = UIUtil.getContextHelpForeground(); toolTipText = Money.tokens(spent) }
                    }
                }
                row("Requirement:") { cell(requirement).align(AlignX.FILL) }
                row("Agent:") { cell(agent).align(AlignX.FILL) }
                row("Attempts:") { cell(attempts) }
                row("") { cell(allowDirty) }
                row {
                    if (!running) {
                        button("Start") { start() }.primary()
                    } else {
                        button(if (stopping) "Stopping…" else "Stop After This One") { stop(now = false) }
                            .applyToComponent { isEnabled = !stopping }.gap(RightGap.SMALL)
                        button("Stop Now") { stop(now = true) }
                    }
                }
                row {
                    comment(
                        "Each requirement gets its own git worktree and branch (harness/REQ-NNN), the agent, then the gate. " +
                            "Nothing is merged: a green requirement waits on its branch for your review.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                if (!running) {
                    row {
                        link("Connect your agents…") {
                            ConnectAgentsDialog(project).show()
                            // The dialog may have picked the Harness agent: the field shows what will run.
                            agent.text = settings.harnessAgent
                        }
                            .applyToComponent { toolTipText = "Specgate's tools and skills for JetBrains Air and the AI Assistant's agents" }
                    }
                }
            },
            BorderLayout.CENTER,
        )
        form.revalidate()
        form.repaint()
    }

    private fun start() {
        val root = settings.projectRoot ?: return
        val req = requirement.selectedItem as String? ?: return
        settings.harnessAgent = agent.text
        settings.harnessMaxAttempts = attempts.value as Int
        settings.harnessAllowDirty = allowDirty.isSelected
        timeline.clear()
        console.text = ""
        stderr.setLength(0)
        results = emptyList()
        stopping = false
        working = null
        spent = Spend.NONE
        agents = null
        showOutcome(null)
        val args = HarnessJson.runArgs(
            requirements = if (req == ALL) emptyList() else listOf(req),
            agent = settings.harnessAgent.ifEmpty { null },
            maxAttempts = settings.harnessMaxAttempts,
            allowDirty = settings.harnessAllowDirty,
            projectDir = root.path,
        )
        ApplicationManager.getApplication().executeOnPooledThread {
            val exe = settings.executable()
            ApplicationManager.getApplication().invokeLater({
                if (exe == null) {
                    commands.notify("specgate was not found. Set its path in Settings | Tools | Specgate.", NotificationType.ERROR)
                    return@invokeLater
                }
                // The harness cuts its branches from the last commit: save first, so what is on
                // disk is what you see. Here, not in the click: a button's listener lacks the
                // write-intent lock saving needs (2025.1+); an invokeLater runnable holds it.
                FileDocumentManager.getInstance().saveAllDocuments()
                val p = HarnessProcess(
                    exe, root, args,
                    onEvent = { e -> ui { onEvent(e) } },
                    onStderr = { t -> synchronized(stderr) { stderr.append(t) } },
                    onExit = { code -> ui { finished(code) } },
                )
                process = p
                p.start()
                renderForm()
            }, project.disposed)
        }
    }

    // Any modality: the run goes on under an open dialog, and so does what it shows.
    private fun ui(block: () -> Unit) =
        ApplicationManager.getApplication().invokeLater(block, com.intellij.openapi.application.ModalityState.any(), project.disposed)

    /** Internal for tests: what the console shows. */
    internal fun consoleText(): String = console.text

    /** Internal for the snapshot test, which replays a recorded stream. */
    internal fun onEvent(e: HarnessEvent) {
        when (e) {
            is HarnessEvent.Output -> {
                console.append(e.text)
                console.caretPosition = console.document.length
            }
            // An agent whose stream specgate reads (claude) prints nothing raw:
            // the console shows what it says in full and each step it takes.
            is HarnessEvent.Note -> if (e.text.isNotBlank()) {
                val line = if (e.kind == "step") "› ${e.text}" else e.text.trim()
                console.append((if (console.text.isEmpty() || console.text.endsWith("\n")) "" else "\n") + line + "\n")
                console.caretPosition = console.document.length
            }
            is HarnessEvent.RunEnd -> {
                results = e.results.ifEmpty { results }
                showOutcome(e)
            }
            is HarnessEvent.Result -> results = results.filterNot { it.requirement == e.result.requirement } + e.result
            is HarnessEvent.AgentEnd -> working = null
            is HarnessEvent.Usage -> if (e.final) {
                spent += e.spend
                if (running) renderForm()
            } else {
                // While the agent works, its own line says what it holds.
                working?.takeIf { it < timeline.size() }?.let { i -> timeline.set(i, timeline[i].copy(aside = Timeline.working(e))) }
            }
            else -> Unit
        }
        Timeline.describe(e)?.let {
            timeline.addElement(it)
            if (e is HarnessEvent.AgentStart) working = timeline.size() - 1
            timelineList.ensureIndexIsVisible(timeline.size() - 1)
        }
    }

    private fun finished(code: Int) {
        process = null
        stopping = false
        renderForm()
        if (outcome.componentCount == 0) {
            // It died before its run-end: what it wrote for a person says why.
            val why = synchronized(stderr) { stderr.toString() }.trim().lines().takeLast(30).joinToString("\n")
            console.append(if (console.text.isEmpty()) why else "\n$why")
            showOutcome(HarnessEvent.RunEnd(emptyList(), listOf(com.rsaglobaltech.specgate.cli.Diagnostic("error", "exit", "The run ended with exit $code.", null)), null))
        }
        store.reload()
    }

    private fun showOutcome(end: HarnessEvent.RunEnd?) {
        lastEnd = end
        outcome.removeAll()
        if (end != null) outcome.add(outcomeCard(end), BorderLayout.CENTER)
        outcome.revalidate()
        outcome.repaint()
        if (end == null) return
        val passed = end.results.count { it.result == "pass" }
        when {
            end.results.isEmpty() -> Unit
            passed == end.results.size -> commands.notify("<b>Harness</b>: ${end.results.joinToString(", ") { it.requirement }} passed the gate, on its branch for review.")
            else -> commands.notify("<b>Harness</b>: $passed of ${end.results.size} passed.", NotificationType.WARNING)
        }
    }

    private fun outcomeCard(end: HarnessEvent.RunEnd): JComponent {
        val refused = end.problems.firstOrNull { it.severity == "error" }
        if (end.results.isEmpty() && refused != null) return refusedCard(refused)
        val failed = end.results.any { it.result != "pass" && it.result != "question" }
        val asked = end.results.any { it.result == "question" }
        val color = when {
            end.results.isEmpty() || failed -> Palette.red
            asked -> Palette.amber
            else -> Palette.green
        }
        val total = Spend.sum(end.results.map { it.spend })
        return card(color) {
            if (end.results.size > 1) {
                row {
                    comment(
                        listOfNotNull(
                            end.results.groupingBy { if (it.result == "pass") "passed" else if (it.result == "question") "asked" else "failed" }
                                .eachCount().entries.joinToString(" · ") { "${it.value} ${it.key}" },
                            end.results.mapNotNull { it.attempts }.sum().takeIf { it > 0 }?.let(Timeline::attempts),
                            end.results.mapNotNull { it.durationMs }.sum().takeIf { it > 0 }?.let { GatePanel.duration(it) },
                            Money.cost(total),
                        ).joinToString(" · "),
                    )
                }
            }
            for (r in end.results) result(r)
            if (end.stoppedBy != null) row { comment("Stopped by ${end.stoppedBy}: the rest were not attempted.", MAX_LINE_LENGTH_WORD_WRAP) }
            if (end.results.isNotEmpty() && !total.reported) {
                row {
                    comment("Cost: this agent did not report its tokens.").gap(RightGap.SMALL)
                }
                row {
                    link("Use Claude with cost reporting") {
                        agent.text = Money.CLAUDE_WITH_COST
                        commands.notify("The Agent field now runs Claude through <code>specgate harness events --from claude</code>, which reports tokens and cost. Start runs it.")
                    }
                }
            }
        }
    }

    /** One requirement's lines in the outcome card: what happened, what it cost, what next. */
    private fun com.intellij.ui.dsl.builder.Panel.result(r: RequirementResult) {
        val passed = r.result == "pass"
        row {
            icon(if (passed) SpecgateIcons.GatePassed else if (r.result == "question") SpecgateIcons.ReqWaiting else SpecgateIcons.GateFailed)
                .gap(RightGap.SMALL)
            link(r.requirement) { SpecgateWindow.showRequirement(project, r.requirement) }.gap(RightGap.SMALL)
            label(Timeline.result(r).text.removePrefix(r.requirement).trim())
                .applyToComponent { font = JBFont.label().asBold() }
        }
        val meta = listOfNotNull(
            r.failedStage?.takeIf { !passed }?.let { "at $it" },
            r.attempts?.let(Timeline::attempts),
            r.durationMs?.let { GatePanel.duration(it) },
            Money.cost(r.spend),
        ).joinToString(" · ")
        if (meta.isNotEmpty()) row { comment(meta + (Money.tokens(r.spend)?.let { "<br>$it" } ?: "")) }
        r.branch?.takeIf { passed || r.workPreserved }?.let { b ->
            row {
                label(b).applyToComponent { font = monoFont(); foreground = UIUtil.getContextHelpForeground() }.gap(RightGap.SMALL)
                link("Copy") {
                    CopyPasteManager.getInstance().setContents(StringSelection(b))
                    commands.notify("Copied: $b")
                }
            }
        }
        if (!passed && r.result != "question") {
            r.error?.let { err -> row { comment(rich(failureSummary(err)).replace("\n", "<br>"), MAX_LINE_LENGTH_WORD_WRAP) } }
        }
        row {
            when {
                passed -> r.branch?.let { b ->
                    if (gitAvailable) button("Review and Merge…") { SpecgateWindow.showBranch(project, b) }.primary()
                }
                r.result == "question" -> button("Answer It") { SpecgateWindow.answerFor(project, r.requirement) }.primary()
                else -> {
                    button("Retry") { retry(r.requirement) }.applyToComponent { isEnabled = !running }.primary().gap(RightGap.SMALL)
                    r.branch?.takeIf { r.workPreserved && gitAvailable }?.let { b ->
                        button("Review Branch") { SpecgateWindow.showBranch(project, b) }.gap(RightGap.SMALL)
                    }
                    r.error?.let { err ->
                        link("Show Full Error") {
                            console.append((if (console.text.isEmpty()) "" else "\n") + "── ${r.requirement} ──\n" + err.trim() + "\n")
                            console.caretPosition = console.document.length
                        }
                    }
                }
            }
        }
    }

    private val gitAvailable get() = com.rsaglobaltech.specgate.git.HarnessGit.of(project) != null

    /** A run that did not start: why, in the CLI's words, and the step that fixes it. */
    private fun refusedCard(d: com.rsaglobaltech.specgate.cli.Diagnostic): JComponent {
        val lines = d.message.lines().map { it.trim() }.filter { it.isNotEmpty() }
        val fixLine = lines.firstOrNull { it.startsWith("fix:") }?.removePrefix("fix:")?.trim()
        return when {
            d.code == "harness_agent_unavailable" -> card(Palette.red) {
                row {
                    icon(SpecgateIcons.GateFailed).gap(RightGap.SMALL)
                    label("The agent did not answer").applyToComponent { font = JBFont.label().asBold(); foreground = Palette.red }
                }
                // The first line names the code; the next ones say which agent and why.
                lines.drop(1).filterNot { it.startsWith("fix:") || it.startsWith("`specgate harness doctor`") }
                    .forEach { l -> row { text(rich(l), MAX_LINE_LENGTH_WORD_WRAP) } }
                (fixLine ?: d.fix)?.let { f -> row { comment(rich(f), MAX_LINE_LENGTH_WORD_WRAP) } }
                row {
                    button(if (checking) "Checking…" else "Check Agents") { checkAgents() }
                        .applyToComponent { isEnabled = !checking }.primary().gap(RightGap.SMALL)
                    link("Use Claude") { agent.text = Money.CLAUDE_WITH_COST }
                }
                row {
                    comment(
                        "Check Agents runs <code>specgate harness doctor</code>: each agent in harness.config.yaml, installed and answering. " +
                            "An empty Agent field uses that file's.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                agentChecks()
            }
            d.message.contains("Working tree is not clean") -> card(Palette.amber) {
                row {
                    icon(SpecgateIcons.ReqWaiting).gap(RightGap.SMALL)
                    label("Uncommitted files").applyToComponent { font = JBFont.label().asBold(); foreground = Palette.amber }
                }
                row {
                    text(
                        "The harness builds each branch from the last commit. Commit your changes first, " +
                            "or start anyway: the branch is built without them, and they stay as they are.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                row {
                    button("Commit…") {
                        val actions = com.intellij.openapi.actionSystem.ActionManager.getInstance()
                        actions.getAction("CheckinProject")?.let { a ->
                            actions.tryToExecute(a, null, this@HarnessPanel, "SpecgateHarness", true)
                        }
                    }.primary().gap(RightGap.SMALL)
                    button("Start Without Them") {
                        allowDirty.isSelected = true
                        start()
                    }
                }
            }
            else -> banner(Palette.red, "The run did not start", lines.take(3).joinToString(" "), fixLine ?: d.fix)
        }
    }

    /** What `harness doctor` found, one row per agent. */
    private fun com.intellij.ui.dsl.builder.Panel.agentChecks() {
        when (val a = agents) {
            null -> Unit
            is Outcome.Failed -> row { comment(rich(a.message), MAX_LINE_LENGTH_WORD_WRAP) }
            is Outcome.Ok -> for (c in a.value) {
                val ok = c.installed && c.answered != false
                row {
                    icon(if (ok) SpecgateIcons.GatePassed else SpecgateIcons.GateFailed).gap(RightGap.SMALL)
                    label(c.program ?: c.agent).applyToComponent { font = monoFont(); toolTipText = c.agent }.gap(RightGap.SMALL)
                    val cred = c.credential
                    comment(
                        when {
                            !c.installed -> "not installed"
                            cred != null && !cred.held -> "no ${cred.provider} credential in sbx"
                            c.answered == true -> "answers"
                            c.answered == false -> "does not answer"
                            else -> "installed"
                        } + if (cred != null && cred.held) " · ${cred.provider} credential in sbx" else "",
                    )
                }
                listOfNotNull(c.reason, c.fix).forEach { t -> row { comment(rich(t), MAX_LINE_LENGTH_WORD_WRAP) } }
            }
        }
    }

    private fun checkAgents() {
        checking = true
        lastEnd?.let(::redraw)
        commands.run(
            "Checking the agents",
            { it.doctor() },
            cancellable = true,
            failed = { f ->
                checking = false
                agents = f
                lastEnd?.let(::redraw)
            },
        ) { found ->
            checking = false
            agents = Outcome.Ok(found)
            lastEnd?.let(::redraw)
        }
    }

    /** The outcome card again, without a second notification. */
    private fun redraw(end: HarnessEvent.RunEnd) {
        outcome.removeAll()
        outcome.add(outcomeCard(end), BorderLayout.CENTER)
        outcome.revalidate()
        outcome.repaint()
    }

    private fun retry(req: String) {
        if (running) return
        prepare(req)
        start()
    }

    /**
     * The lines of a gate failure a person reads first: where it failed and the
     * failing tests, not the runner's banner.
     */
    internal fun failureSummary(error: String): String {
        val lines = error.lines().map { it.trimEnd() }.filter { it.isNotBlank() }
        val head = lines.firstOrNull()
        val failing = lines.filter { it.trimStart().startsWith("✖") || it.contains("FAIL") || it.contains("AssertionError") }
            .map { it.trim() }.distinct().take(3)
        return (listOfNotNull(head) + failing).distinct().joinToString("\n").ifEmpty { lines.take(3).joinToString("\n") }
    }

    private fun stop(now: Boolean) {
        val p = process ?: return
        if (now) {
            commands.run("Stopping the harness", { it.stopHarness(now = true) }) { requested -> if (!requested) p.kill() }
        } else {
            stopping = true
            renderForm()
            commands.run("Asking the harness to stop", { it.stopHarness(now = false) }) {
                commands.notify("The harness finishes the requirement in progress and starts no other.")
            }
        }
    }

    override fun dispose() {
        process?.kill()
    }

    private class Renderer : ColoredListCellRenderer<TimelineItem>() {
        override fun customizeCellRenderer(list: JList<out TimelineItem>, value: TimelineItem?, index: Int, selected: Boolean, focus: Boolean) {
            if (value == null) return
            val note = value.tone == Tone.NOTE
            // An attempt's steps sit under it. Its padding, not a border: the icon
            // paints at the padding, so a border would move the text alone.
            val nested = note || value.tone == Tone.AGENT || value.tone == Tone.GATE_PASS || value.tone == Tone.GATE_FAIL || value.tone == Tone.SPEND
            ipad = JBUI.insets(3, if (nested) 28 else 10, 3, 8)
            icon = when (value.tone) {
                Tone.START -> SpecgateIcons.Run
                Tone.AGENT -> SpecgateIcons.ReqPartial
                Tone.GATE_PASS, Tone.PASS -> SpecgateIcons.GatePassed
                Tone.GATE_FAIL, Tone.FAIL -> SpecgateIcons.GateFailed
                Tone.QUESTION -> SpecgateIcons.ReqWaiting
                Tone.NOTE, Tone.SPEND -> null
                Tone.END -> SpecgateIcons.ToolWindow
            }
            append(
                value.text,
                when (value.tone) {
                    Tone.PASS, Tone.FAIL, Tone.END -> SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES
                    Tone.NOTE -> SimpleTextAttributes.GRAYED_SMALL_ATTRIBUTES
                    Tone.SPEND -> SimpleTextAttributes(SimpleTextAttributes.STYLE_BOLD, Palette.green)
                    else -> SimpleTextAttributes.REGULAR_ATTRIBUTES
                },
            )
            value.aside?.let { append("  $it", SimpleTextAttributes.GRAYED_ATTRIBUTES) }
            iconTextGap = JBUI.scale(6)
        }
    }

    private companion object {
        const val ALL = "All pending"
    }
}

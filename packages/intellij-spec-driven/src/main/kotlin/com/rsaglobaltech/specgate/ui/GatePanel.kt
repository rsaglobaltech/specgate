package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.Disposable
import com.intellij.openapi.actionSystem.ActionManager
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.DefaultActionGroup
import com.intellij.openapi.project.DumbAwareAction
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.SimpleToolWindowPanel
import com.intellij.ui.ColoredListCellRenderer
import com.intellij.ui.SimpleTextAttributes
import com.intellij.ui.components.JBList
import com.intellij.ui.components.JBScrollPane
import com.intellij.ui.components.JBTextArea
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.MAX_LINE_LENGTH_WORD_WRAP
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.TopGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.UIUtil
import com.rsaglobaltech.specgate.cli.Diagnostic
import com.rsaglobaltech.specgate.cli.GateRun
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.Stage
import java.awt.BorderLayout
import java.awt.Dimension
import java.time.Duration
import java.time.Instant
import javax.swing.DefaultListModel
import javax.swing.JComponent
import javax.swing.JList
import javax.swing.JPanel
import javax.swing.ListSelectionModel

/**
 * The gate, as CI runs it: `specgate check --last` when the tab opens, and
 * Run Gate for `specgate check`. Each stage with its result and time; a
 * stage's findings, with the CLI's fix, below; the tests' output when they
 * failed.
 */
class GatePanel(
    private val project: Project,
    private val onTitle: (String) -> Unit,
) : SimpleToolWindowPanel(true, true), Disposable {
    private val store = ProjectStore.of(project)
    private val commands = Commands(project)
    private val model = DefaultListModel<Stage>()
    internal val list = JBList(model)
    private val detail = WidthTracking()
    private val header = JPanel(BorderLayout()).apply { border = JBUI.Borders.empty(10, 12, 8, 12) }

    /** The run started here, with its log; shown until the gate runs again elsewhere. */
    private var fresh: GateRun? = null
    private var freshStamp: String? = null
    private var awaitingStamp = false
    private var running = false
    private var refusal: Outcome.Failed? = null
    private var shown: GateRun? = null

    init {
        list.selectionMode = ListSelectionModel.SINGLE_SELECTION
        list.cellRenderer = Renderer()
        list.addListSelectionListener { if (!it.valueIsAdjusting) showStage(list.selectedValue) }
        setContent(JPanel(BorderLayout()).apply {
            add(header, BorderLayout.NORTH)
            add(splitView(list, detail, "Specgate.gate.split", 0.4f), BorderLayout.CENTER)
        })
        toolbar = ActionManager.getInstance()
            .createActionToolbar("SpecgateGate", DefaultActionGroup(RunAction(), RefreshAction(store::reload), SettingsAction(project)), true)
            .also { it.targetComponent = this }
            .component
        project.messageBus.connect(this).subscribe(ProjectStore.TOPIC, object : ProjectStore.Listener {
            override fun changed() = render()
        })
        render()
    }

    private fun stored(): GateRun? = (store.last?.gate as? Outcome.Ok)?.value

    private fun render() {
        val last = stored()
        if (awaitingStamp) {
            // The reload after our run: the lastCheck it read is the one our run wrote.
            freshStamp = last?.ranAt
            awaitingStamp = false
        } else if (fresh != null && last?.ranAt != freshStamp) {
            fresh = null // the gate ran again elsewhere, in a terminal or in CI
        }
        val run = fresh?.copy(ranAt = fresh?.ranAt ?: last?.ranAt, branch = last?.branch, commit = last?.commit) ?: last
        fill(run)
    }

    /** Internal for the snapshot test. */
    internal fun fill(run: GateRun?) {
        shown = run
        val selected = list.selectedValue?.name
        onTitle(
            when {
                running -> "Gate …"
                run == null -> "Gate"
                run.passed -> "Gate ✓"
                else -> "Gate ✗"
            },
        )
        header.removeAll()
        header.add(summary(run), BorderLayout.CENTER)
        header.revalidate()
        header.repaint()
        model.clear()
        run?.stages?.forEach(model::addElement)
        if (model.isEmpty) {
            list.emptyText.text = if (run == null) "The gate has not run here yet." else "No stage ran."
            // The header already says what the gate runs; say it once.
            detail.set(panel { })
            return
        }
        val firstFailed = (0 until model.size()).firstOrNull { model[it].result == "failed" }
        val keep = (0 until model.size()).firstOrNull { model[it].name == selected }
        list.selectedIndex = keep ?: firstFailed ?: 0
        showStage(list.selectedValue)
    }

    private fun summary(run: GateRun?): JComponent {
        val color = when {
            running -> Palette.brand
            run == null -> null
            run.passed -> Palette.green
            else -> Palette.red
        }
        return card(color) {
            row {
                val icon = when {
                    run == null || running -> SpecgateIcons.GateSkipped
                    run.passed -> SpecgateIcons.GatePassed
                    else -> SpecgateIcons.GateFailed
                }
                icon(icon).gap(RightGap.SMALL)
                label(
                    when {
                        running -> "The gate is running…"
                        run == null -> "No gate yet"
                        run.passed -> "Gate passed"
                        else -> "Gate failed"
                    },
                ).applyToComponent { font = JBFont.h3().asBold(); color?.let { foreground = it } }
                    .resizableColumn()
                button(if (running) "Running…" else "Run Gate") { run() }
                    .applyToComponent { isEnabled = !running; this.icon = SpecgateIcons.Run }
                    .primary()
            }
            if (run != null) {
                val failed = run.stages.count { it.result == "failed" }
                val passed = run.stages.count { it.result == "passed" }
                val where = listOfNotNull(
                    run.ranAt?.let(::ago),
                    run.branch?.let { "on $it" },
                    run.commit?.take(7),
                ).joinToString(" · ")
                row {
                    comment(
                        listOfNotNull(
                            "$passed passed",
                            failed.takeIf { it > 0 }?.let { "$it failed" },
                            run.stages.count { it.result == "skipped" }.takeIf { it > 0 }?.let { "$it skipped" },
                            where.ifEmpty { null },
                        ).joinToString(" · "),
                    )
                }
            } else if (!running) {
                row { comment("specgate check runs what CI runs: the specification, the links, the coverage and your tests.", MAX_LINE_LENGTH_WORD_WRAP) }
            }
            refusal?.let { r ->
                row { text("<b>${escape(r.message)}</b>", MAX_LINE_LENGTH_WORD_WRAP) }
                r.fix?.let { row { comment(escape(it), MAX_LINE_LENGTH_WORD_WRAP) } }
            }
        }
    }

    private fun showStage(stage: Stage?) {
        if (stage == null) return
        val run = shown
        detail.set(
            panel {
                title(stageName(stage.name), resultLine(stage), iconOf(stage))
                stage.command?.let { c -> row { label(c).applyToComponent { font = monoFont(); foreground = UIUtil.getContextHelpForeground() } } }
                if (stage.findings.isEmpty()) {
                    row { comment(if (stage.result == "skipped") "Skipped: nothing to check, or not configured." else "No findings.") }
                }
                for (f in stage.findings) {
                    row { cell(finding(f)).align(AlignX.FILL) }
                }
                if (run != null && run.log.isNotBlank() && stage.name == "tests" && stage.result == "failed") {
                    group("Output", indent = false) {
                        row { cell(console(run.log)).align(AlignX.FILL) }
                    }
                }
            },
        )
    }

    private fun finding(d: Diagnostic): JComponent {
        val color = when (d.severity) {
            "error" -> Palette.red
            "warning" -> Palette.amber
            else -> Palette.brand
        }
        return card(color) {
            row {
                label(d.code).applyToComponent { font = JBFont.small().asBold(); foreground = color }
            }
            row { text(rich(d.message), MAX_LINE_LENGTH_WORD_WRAP) }
            d.fix?.let { row { comment(rich(it), MAX_LINE_LENGTH_WORD_WRAP) } }
        }
    }

    private fun console(text: String): JComponent {
        val area = JBTextArea(text.trimEnd().lines().takeLast(400).joinToString("\n")).apply {
            isEditable = false
            font = consoleFont()
            lineWrap = false
            caretPosition = document.length
        }
        return JBScrollPane(area).apply { preferredSize = Dimension(JBUI.scale(200), JBUI.scale(220)) }
    }

    /** Runs `specgate check`, the whole gate with the project's tests; Cancel stops them. */
    fun run() {
        if (running) return
        running = true
        refusal = null
        fill(fresh ?: stored())
        commands.run(
            "The gate: specgate check",
            { it.check() },
            cancellable = true,
            failed = {
                running = false
                refusal = it
                fill(fresh ?: stored())
            },
        ) { run ->
            running = false
            fresh = run
            awaitingStamp = true
            if (run.passed) commands.notify("<b>Gate passed</b>: ${run.stages.count { it.result == "passed" }} stages green.")
            else commands.notify(
                "<b>Gate failed</b>: " + (run.problems.firstOrNull { it.severity == "error" }?.message ?: "a stage failed."),
                com.intellij.notification.NotificationType.WARNING,
            )
            fill(run)
        }
    }

    override fun dispose() = Unit

    private inner class RunAction : DumbAwareAction("Run Gate", "Run specgate check", SpecgateIcons.Run) {
        override fun actionPerformed(e: AnActionEvent) = run()
        override fun update(e: AnActionEvent) {
            e.presentation.isEnabled = !running
        }
        override fun getActionUpdateThread() = ActionUpdateThread.EDT
    }

    private class Renderer : ColoredListCellRenderer<Stage>() {
        override fun customizeCellRenderer(list: JList<out Stage>, value: Stage?, index: Int, selected: Boolean, focus: Boolean) {
            if (value == null) return
            border = JBUI.Borders.empty(4, 10)
            icon = iconOf(value)
            append(stageName(value.name), if (value.result == "failed") SimpleTextAttributes.REGULAR_BOLD_ATTRIBUTES else SimpleTextAttributes.REGULAR_ATTRIBUTES)
            value.ms?.let { append("  ${duration(it)}", SimpleTextAttributes.GRAYED_ATTRIBUTES) }
            val issues = value.findings.count { it.severity == "error" || it.severity == "warning" }
            if (issues > 0) append("  · $issues finding${if (issues == 1) "" else "s"}", SimpleTextAttributes.GRAYED_SMALL_ATTRIBUTES)
            iconTextGap = JBUI.scale(6)
        }
    }

    companion object {
        private val NAMES = mapOf(
            "ids" to "Requirement ids",
            "changes" to "Changes",
            "validate" to "Specification",
            "architecture" to "Architecture",
            "tests" to "Tests",
            "scenarios" to "Scenarios",
            "quality" to "Quality",
            "principles" to "Principles",
        )

        fun stageName(id: String) = NAMES[id] ?: id.replaceFirstChar { it.uppercase() }

        fun iconOf(s: Stage) = when (s.result) {
            "passed" -> SpecgateIcons.GatePassed
            "failed" -> SpecgateIcons.GateFailed
            else -> SpecgateIcons.GateSkipped
        }

        fun resultLine(s: Stage) = listOfNotNull(s.result, s.ms?.let(::duration)).joinToString(" · ")

        fun duration(ms: Long): String = when {
            ms < 1000 -> "$ms ms"
            ms < 60_000 -> "%.1f s".format(ms / 1000.0)
            else -> "${ms / 60_000} min ${(ms % 60_000) / 1000} s"
        }

        /** "3 min ago", from an ISO instant; the instant itself when it does not parse. */
        fun ago(iso: String, now: Instant = Instant.now()): String = try {
            val d = Duration.between(Instant.parse(iso), now)
            when {
                d.seconds < 60 -> "just now"
                d.toMinutes() < 60 -> "${d.toMinutes()} min ago"
                d.toHours() < 24 -> "${d.toHours()} h ago"
                else -> "${d.toDays()} d ago"
            }
        } catch (e: Exception) {
            iso
        }

    }
}

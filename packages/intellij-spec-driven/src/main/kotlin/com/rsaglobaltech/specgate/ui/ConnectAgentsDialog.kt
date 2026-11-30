package com.rsaglobaltech.specgate.ui

import com.intellij.execution.configurations.GeneralCommandLine
import com.intellij.execution.util.ExecUtil
import com.intellij.ide.BrowserUtil
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.application.ModalityState
import com.intellij.openapi.ide.CopyPasteManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.ui.ComboBox
import com.intellij.openapi.ui.DialogWrapper
import com.intellij.ui.components.JBScrollPane
import com.intellij.ui.components.JBTextArea
import com.intellij.ui.dsl.builder.AlignX
import com.intellij.ui.dsl.builder.MAX_LINE_LENGTH_WORD_WRAP
import com.intellij.ui.dsl.builder.Panel
import com.intellij.ui.dsl.builder.RightGap
import com.intellij.ui.dsl.builder.TopGap
import com.intellij.ui.dsl.builder.panel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.intellij.util.ui.UIUtil
import com.rsaglobaltech.specgate.cli.AgentsConnected
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.Skills
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import java.awt.BorderLayout
import java.awt.Dimension
import java.awt.datatransfer.StringSelection
import java.io.File
import java.util.concurrent.ConcurrentHashMap
import javax.swing.JComponent
import javax.swing.JPanel

/**
 * The coding agents you use, each as a card: whether it is installed, the model
 * it runs, specgate's tools (MCP) and its commands and skills, and which one the
 * Harness runs. Then JetBrains Air and the AI Assistant's chat. Every change
 * goes through the CLI: `config set agent`, `mcp install --client`, `agents
 * init`. A tool's provider, key and login stay the tool's own.
 */
class ConnectAgentsDialog(private val project: Project) : DialogWrapper(project, true) {
    private val commands = Commands(project)
    private val settings = SpecgateSettings.of(project)
    private val body = JPanel(BorderLayout())
    private val home = File(System.getProperty("user.home"))

    private var harnessAgent: Outcome<String?>? = null
    private val versions = ConcurrentHashMap<AgentTool, String>()
    private val found = ConcurrentHashMap<AgentTool, Boolean>()
    private val files = ConcurrentHashMap<AgentTool, Outcome<Skills>>()
    private val failures = ConcurrentHashMap<String, Outcome.Failed>()
    private val models = mutableMapOf<AgentTool, ComboBox<String>>()
    private var openCodeModels: List<String>? = null
    private var air: Outcome<AgentsConnected>? = null
    private var busy: String? = null

    init {
        title = "Connect Your Agents"
        setOKButtonText("Close")
        for (t in AgentTool.entries) {
            models[t] = ComboBox(t.models.toTypedArray()).apply {
                isEditable = true
                (editor.editorComponent as? javax.swing.JTextField)?.let { f ->
                    f.font = monoFont()
                    (f as? com.intellij.ui.components.JBTextField)?.emptyText?.text = "The tool's default"
                }
                selectedItem = ""
            }
        }
        init()
        load()
        render()
    }

    override fun createActions() = arrayOf(okAction)

    override fun createCenterPanel(): JComponent =
        JBScrollPane(body).apply {
            border = JBUI.Borders.empty()
            preferredSize = Dimension(JBUI.scale(620), JBUI.scale(640))
        }

    // ── Loading: each answer re-renders as it comes ──────────────────────────

    private fun background(work: () -> Unit) = ApplicationManager.getApplication().executeOnPooledThread {
        try {
            work()
        } finally {
            ApplicationManager.getApplication().invokeLater({ render() }, ModalityState.any())
        }
    }

    private fun load() {
        background {
            harnessAgent = settings.cli()?.agent() ?: Outcome.Failed("specgate was not found.")
            (harnessAgent as? Outcome.Ok)?.value?.let { cmd ->
                AgentTool.of(cmd)?.let { t -> ui { models[t]?.selectedItem = t.modelOf(cmd) } }
            }
        }
        for (t in AgentTool.entries) {
            background {
                val exe = t.find()
                found[t] = exe != null
                if (exe != null) versions[t] = version(exe)
            }
            background { settings.cli()?.agentFiles(t.initTool, dryRun = true)?.let { files[t] = it } }
        }
        background {
            val exe = AgentTool.OPENCODE.find() ?: return@background
            val out = run(exe, "models", timeoutMs = 60_000)
            openCodeModels = out?.lines()?.map { it.trim() }?.filter { it.contains('/') && !it.contains(' ') }
            ui {
                val box = models[AgentTool.OPENCODE] ?: return@ui
                val keep = box.selectedItem
                box.removeAllItems()
                openCodeModels?.forEach(box::addItem)
                box.selectedItem = keep
            }
        }
    }

    private fun ui(block: () -> Unit) = ApplicationManager.getApplication().invokeLater(block, ModalityState.any())

    private fun version(exe: File): String =
        run(exe, "--version", timeoutMs = 15_000)?.lines()?.firstOrNull { it.isNotBlank() }?.trim()?.take(40) ?: "installed"

    private fun run(exe: File, arg: String, timeoutMs: Int): String? = try {
        val cmd = GeneralCommandLine(exe.path, arg)
            .withParentEnvironmentType(GeneralCommandLine.ParentEnvironmentType.CONSOLE)
            .withWorkDirectory(System.getProperty("java.io.tmpdir"))
        ExecUtil.execAndGetOutput(cmd, timeoutMs).takeIf { it.exitCode == 0 }?.stdout
    } catch (e: Exception) {
        null
    }

    // ── Rendering ────────────────────────────────────────────────────────────

    private fun render() {
        val current = (harnessAgent as? Outcome.Ok)?.value
        val harnessTool = AgentTool.of(current)
        body.removeAll()
        body.add(
            panel {
                row {
                    text(
                        "The agents you use, and what each needs to work the specgate way: its tools, to read the " +
                            "specification and run the gate; its commands and skills, the loop to follow. One of them " +
                            "implements requirements in the Harness. Provider, key and login stay each tool's own.",
                        MAX_LINE_LENGTH_WORD_WRAP,
                    )
                }
                row {
                    label("Harness agent:").gap(RightGap.SMALL)
                    when {
                        harnessAgent == null -> comment("…")
                        current == null -> comment("none set: the Agent field of the Harness tab, or harness.config.yaml")
                        else -> label(harnessTool?.label ?: "a command of its own")
                            .applyToComponent { font = JBFont.label().asBold(); toolTipText = current }
                    }
                }
                for (t in AgentTool.entries) {
                    row { cell(toolCard(t, harnessTool == t, current)).align(AlignX.FILL) }.topGap(TopGap.SMALL)
                }
                row { cell(airCard()).align(AlignX.FILL) }.topGap(TopGap.SMALL)
            }.apply { border = JBUI.Borders.empty(4, 4, 8, 12) },
            BorderLayout.NORTH,
        )
        body.revalidate()
        body.repaint()
    }

    private fun toolCard(t: AgentTool, isHarness: Boolean, current: String?): JComponent = card(if (isHarness) Palette.brand else null) {
        val installed = found[t]
        row {
            icon(HexIcon(if (installed == true) Palette.brandFill else Palette.grey, 14)).gap(RightGap.SMALL)
            label(t.label).applyToComponent { font = JBFont.h4().asBold() }.gap(RightGap.SMALL)
            comment(
                when (installed) {
                    null -> "…"
                    false -> "Not installed"
                    true -> versions[t] ?: "installed"
                },
            ).resizableColumn()
            if (isHarness) {
                icon(SpecgateIcons.GatePassed).gap(RightGap.SMALL)
                label("Harness agent").applyToComponent { foreground = Palette.green; font = JBFont.label().asBold() }
            }
        }
        if (installed == false) {
            row {
                link("Install ${t.label} ↗") { BrowserUtil.browse(t.installUrl) }
                comment("then open this again.")
            }
            return@card
        }
        row("Model:") {
            cell(models.getValue(t)).align(AlignX.FILL).resizableColumn()
        }
        row {
            comment(
                when (t) {
                    AgentTool.CLAUDE -> "sonnet, opus or haiku, or a full model id. Its runs report tokens and cost."
                    AgentTool.CODEX -> "Empty for Codex's default. Your ChatGPT login or OPENAI_API_KEY, as Codex has it. Cost is not reported."
                    AgentTool.OPENCODE -> openCodeModels?.let {
                        "${it.size} models from your OpenCode providers (provider/model): add a provider in OpenCode and it shows here. Cost is not reported."
                    } ?: "provider/model, as `opencode models` lists them…"
                },
                MAX_LINE_LENGTH_WORD_WRAP,
            )
        }
        row {
            val model = (models.getValue(t).selectedItem as? String)?.trim().orEmpty()
            val command = t.command(model)
            val same = current != null && current.trim() == command
            button(if (same) "Harness Agent ✓" else if (isHarness) "Update Harness Agent" else "Use for Harness") { useForHarness(t) }
                .applyToComponent { isEnabled = busy == null && !same; toolTipText = command }
                .also { if (!same) it.primary() }
        }
        separatorRow()
        val connected = t.hasSpecgate(settings.projectRoot, home)
        statusRow(
            connected,
            if (connected) "Specgate's tools: connected" else "Specgate's tools: not yet",
            when (t) {
                AgentTool.CLAUDE -> "In this project's .mcp.json; Claude Code asks once to trust it."
                AgentTool.CODEX -> "In your own Codex configuration (codex mcp add), every project's, with its tools approved " +
                    "for the Harness, where codex exec has nobody to ask (specgate after 1.7.0)."
                AgentTool.OPENCODE -> "In this project's opencode.json."
            },
            if (connected) null else "Connect" to { connect(t) },
        )
        failures[t.mcpClient]?.let { f -> row { cell(banner(Palette.red, "Not connected", f.message, f.fix)).align(AlignX.FILL) } }
        val f = files[t]
        val missing = (f as? Outcome.Ok)?.value?.written?.size
        statusRow(
            missing == 0,
            when {
                f == null -> "Commands and skills: …"
                f is Outcome.Failed -> "Commands and skills: ${f.message}"
                missing == 0 -> "Commands and skills: in this project"
                else -> "Commands and skills: $missing to add"
            },
            "specgate agents init --tool ${t.initTool}: /specgate commands and the loop's skills. Commit them for the team.",
            if (missing != null && missing > 0) "Add" to { addFiles(t) } else null,
        )
    }

    private fun Panel.separatorRow() = row { }.topGap(TopGap.SMALL)

    private fun Panel.statusRow(ok: Boolean, title: String, note: String, action: Pair<String, () -> Unit>?) {
        row {
            icon(if (ok) SpecgateIcons.GatePassed else SpecgateIcons.GateSkipped).gap(RightGap.SMALL)
            label(title).applyToComponent { font = JBFont.label().asBold() }.resizableColumn()
            action?.let { (text, act) -> button(text) { act() }.applyToComponent { isEnabled = busy == null } }
        }
        row { comment(note, MAX_LINE_LENGTH_WORD_WRAP) }
    }

    private fun airCard(): JComponent = card(null) {
        val connected = airHasSpecgate()
        row {
            icon(HexIcon(Palette.brandFill, 14)).gap(RightGap.SMALL)
            label("JetBrains Air and the AI Assistant's chat").applyToComponent { font = JBFont.h4().asBold() }
        }
        statusRow(
            connected,
            if (connected) "Specgate's tools: connected for Air" else "Specgate's tools: not yet",
            "~/.jetbrains/mcp/mcp.json, your own, every project's (specgate mcp install --client jetbrains). " +
                "The AI Assistant's chat keeps its servers as a setting: paste the entry Connect shows.",
            "Connect" to { connectAir() },
        )
        failures["jetbrains"]?.let { f -> row { cell(banner(Palette.red, "Not connected", f.message, f.fix)).align(AlignX.FILL) } }
        (air as? Outcome.Ok)?.value?.let { c ->
            row {
                cell(JBTextArea(c.aiAssistant).apply {
                    isEditable = false
                    font = monoFont()
                    rows = 6
                    border = JBUI.Borders.empty(6, 8)
                    background = UIUtil.getTextFieldBackground()
                }).align(AlignX.FILL)
            }
            row {
                link("Copy") {
                    CopyPasteManager.getInstance().setContents(StringSelection(c.aiAssistant))
                    commands.notify("Copied: paste it into Settings | Tools | AI Assistant | Model Context Protocol (MCP).")
                }
                comment("Settings | Tools | AI Assistant | Model Context Protocol (MCP) → Add")
            }
        }
    }

    private fun airHasSpecgate(): Boolean = try {
        val f = File(home, ".jetbrains/mcp/mcp.json")
        f.isFile && (com.google.gson.JsonParser.parseString(f.readText()) as? com.google.gson.JsonObject)
            ?.getAsJsonObject("mcpServers")?.has("specgate") == true
    } catch (e: Exception) {
        false
    }

    // ── Actions: each one CLI command ────────────────────────────────────────

    private fun step(key: String, title: String, work: (com.rsaglobaltech.specgate.cli.SpecgateCli) -> Outcome<*>, done: () -> Unit) {
        busy = key
        failures.remove(key)
        render()
        commands.run(
            title,
            { cli -> work(cli) },
            failed = { f ->
                busy = null
                failures[key] = f
                render()
            },
        ) {
            busy = null
            done()
            render()
        }
    }

    private fun useForHarness(t: AgentTool) {
        val command = t.command((models.getValue(t).selectedItem as? String)?.trim().orEmpty())
        step("harness", "Setting the Harness agent", { it.setAgent(command) }) {
            harnessAgent = Outcome.Ok(command)
            settings.harnessAgent = ""
            commands.notify("The Harness runs ${t.label} now (harness.config.yaml).")
        }
    }

    private fun connect(t: AgentTool) = step(t.mcpClient, "Connecting specgate to ${t.label}", { it.connect(t.mcpClient) }) {
        commands.notify("Specgate's tools are connected for ${t.label}.")
    }

    private fun addFiles(t: AgentTool) =
        step("files:${t.name}", "Adding specgate's commands and skills for ${t.label}", { it.agentFiles(t.initTool, dryRun = false) }) {
            background { settings.cli()?.agentFiles(t.initTool, dryRun = true)?.let { files[t] = it } }
        }

    private fun connectAir() {
        busy = "jetbrains"
        failures.remove("jetbrains")
        render()
        commands.run(
            "Connecting specgate to JetBrains Air",
            { it.connectJetBrains() },
            failed = { f ->
                busy = null
                failures["jetbrains"] = f
                render()
            },
        ) { c ->
            busy = null
            air = Outcome.Ok(c)
            render()
        }
    }
}

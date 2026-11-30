package com.rsaglobaltech.specgate.cli

import com.intellij.execution.configurations.GeneralCommandLine
import com.intellij.execution.process.KillableProcessHandler
import com.intellij.execution.process.ProcessEvent
import com.intellij.execution.process.ProcessListener
import com.intellij.execution.process.ProcessOutputTypes
import com.intellij.openapi.util.Key
import java.io.File
import java.nio.charset.StandardCharsets

/**
 * `specgate harness run --format jsonl`, read as it runs: each stdout line is
 * one event; stderr is the prose the CLI writes for a person, kept for when
 * the run dies before its `run-end`. Callbacks come on the process's reader
 * thread.
 */
class HarnessProcess(
    executable: File,
    workDir: File,
    args: List<String>,
    private val onEvent: (HarnessEvent) -> Unit,
    private val onStderr: (String) -> Unit,
    private val onExit: (Int) -> Unit,
) {
    private val handler: KillableProcessHandler
    private val stdout = StringBuilder()

    init {
        val cmd = GeneralCommandLine(listOf(executable.path) + args)
            .withWorkDirectory(workDir)
            .withParentEnvironmentType(GeneralCommandLine.ParentEnvironmentType.CONSOLE)
            .withEnvironment("NO_COLOR", "1")
            .withCharset(StandardCharsets.UTF_8)
        handler = KillableProcessHandler(cmd)
        handler.setShouldKillProcessSoftly(true)
        handler.addProcessListener(object : ProcessListener {
            override fun onTextAvailable(event: ProcessEvent, outputType: Key<*>) {
                when (outputType) {
                    ProcessOutputTypes.STDOUT -> lines(event.text)
                    ProcessOutputTypes.STDERR -> onStderr(event.text)
                }
            }

            override fun processTerminated(event: ProcessEvent) {
                lines("\n")
                onExit(event.exitCode)
            }
        })
    }

    fun start() = handler.startNotify()

    /** Ends the run and every command it started, as `harness stop --now` does. */
    fun kill() = handler.destroyProcess()

    val isRunning: Boolean get() = !handler.isProcessTerminated

    /** A chunk may hold part of a line, or several: an event is parsed once its newline arrives. */
    @Synchronized
    private fun lines(chunk: String) {
        stdout.append(chunk)
        while (true) {
            val nl = stdout.indexOf("\n")
            if (nl < 0) break
            val line = stdout.substring(0, nl).trim()
            stdout.delete(0, nl + 1)
            if (line.isNotEmpty()) HarnessJson.parse(line)?.let(onEvent)
        }
    }
}

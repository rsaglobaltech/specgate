package com.rsaglobaltech.specgate.cli

import com.intellij.execution.configurations.GeneralCommandLine
import com.intellij.execution.process.CapturingProcessHandler
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.progress.ProgressManager
import java.io.File
import java.nio.charset.StandardCharsets

/**
 * Runs the CLI as a terminal would: with the login shell's environment, so a
 * `node` installed by Homebrew, nvm or Volta is found even when the IDE was
 * opened from the Dock.
 */
class ProcessRunner(private val executable: File, private val workDir: File) : Runner {
    override fun run(args: List<String>, timeoutMs: Int): CliResult {
        val cmd = GeneralCommandLine(listOf(executable.path) + args)
            .withWorkDirectory(workDir)
            .withParentEnvironmentType(GeneralCommandLine.ParentEnvironmentType.CONSOLE)
            .withEnvironment("NO_COLOR", "1")
            .withCharset(StandardCharsets.UTF_8)
        val handler = CapturingProcessHandler(cmd)
        // Inside a background task, its Cancel ends the process.
        val indicator = if (ApplicationManager.getApplication() == null) null else ProgressManager.getInstance().progressIndicator
        val out = if (indicator != null) handler.runProcessWithProgressIndicator(indicator, timeoutMs) else handler.runProcess(timeoutMs)
        if (out.isCancelled) return CliResult(-1, "", "Cancelled.", timedOut = false, cancelled = true)
        return CliResult(out.exitCode, out.stdout, out.stderr, out.isTimeout)
    }
}

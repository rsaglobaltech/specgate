package com.rsaglobaltech.specgate.settings

import com.intellij.openapi.components.PersistentStateComponent
import com.intellij.openapi.components.Service
import com.intellij.openapi.components.State
import com.intellij.openapi.components.Storage
import com.intellij.openapi.components.service
import com.intellij.openapi.project.Project
import com.intellij.openapi.util.SystemInfo
import com.intellij.util.EnvironmentUtil
import com.rsaglobaltech.specgate.cli.ProcessRunner
import com.rsaglobaltech.specgate.cli.SpecgateCli
import com.rsaglobaltech.specgate.cli.SpecgateLocator
import java.io.File

/** The project's setting: the CLI's path, empty to find it. Kept in the workspace file, not shared. */
@Service(Service.Level.PROJECT)
@State(name = "SpecgateSettings", storages = [Storage(com.intellij.openapi.components.StoragePathMacros.WORKSPACE_FILE)])
class SpecgateSettings(private val project: Project) : PersistentStateComponent<SpecgateSettings.State> {
    class State {
        var cliPath: String = ""

        /** The Harness tab's last agent command; empty uses harness.config.yaml's. */
        var harnessAgent: String = ""
        var harnessMaxAttempts: Int = 3
        var harnessAllowDirty: Boolean = false
    }

    private var state = State()

    override fun getState(): State = state

    override fun loadState(state: State) {
        this.state = state
    }

    var cliPath: String
        get() = state.cliPath
        set(value) {
            state.cliPath = value.trim()
        }

    var harnessAgent: String
        get() = state.harnessAgent
        set(value) {
            state.harnessAgent = value.trim()
        }

    var harnessMaxAttempts: Int
        get() = state.harnessMaxAttempts
        set(value) {
            state.harnessMaxAttempts = value.coerceIn(1, 10)
        }

    var harnessAllowDirty: Boolean
        get() = state.harnessAllowDirty
        set(value) {
            state.harnessAllowDirty = value
        }

    val projectRoot: File? get() = project.basePath?.let(::File)

    /** The CLI this project would run, or null when none is found. */
    fun executable(configured: String = cliPath): File? = SpecgateLocator.locate(
        projectRoot = projectRoot,
        configured = configured,
        path = EnvironmentUtil.getValue("PATH"),
        windows = SystemInfo.isWindows,
    )

    fun cli(): SpecgateCli? {
        val root = projectRoot ?: return null
        val exe = executable() ?: return null
        return SpecgateCli(ProcessRunner(exe, root), root.path)
    }

    /** A spec-driven project: the folder `docs/specs` that specgate writes. */
    val isSpecgateProject: Boolean get() = projectRoot?.let { File(it, "docs/specs").isDirectory } == true

    companion object {
        fun of(project: Project): SpecgateSettings = project.service()
    }
}

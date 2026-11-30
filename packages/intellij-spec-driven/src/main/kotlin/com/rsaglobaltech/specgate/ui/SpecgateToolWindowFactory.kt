package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.Disposable
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.content.Content
import com.intellij.ui.content.ContentFactory
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import javax.swing.JComponent

/** The Specgate tool window, in a project with `docs/specs` only: one tab per part of the work. */
class SpecgateToolWindowFactory : ToolWindowFactory, DumbAware {
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        fun <T> tab(title: String, make: ((String) -> Unit) -> T) where T : JComponent, T : Disposable {
            // A panel built after the store has loaded titles itself while it
            // is constructed, before its Content exists: keep that title.
            var made: Content? = null
            var early = title
            val panel = make { t -> made?.let { it.displayName = t } ?: run { early = t } }
            val content = ContentFactory.getInstance().createContent(panel, early, false)
            made = content
            content.setDisposer(panel)
            content.isCloseable = false
            toolWindow.contentManager.addContent(content)
        }
        tab("Requirements") { RequirementsPanel(project, it) }
        tab("Changes") { ChangesPanel(project, it) }
        tab("Questions") { QuestionsPanel(project, it) }
        tab("Gate") { GatePanel(project, it) }
        tab("Harness") { HarnessPanel(project, it) }
        // With the Git plugin only: an optional dependency.
        com.rsaglobaltech.specgate.git.HarnessGit.of(project)?.let { git -> tab("Branches") { BranchesPanel(project, git, it) } }
        val store = ProjectStore.of(project)
        if (store.last == null) store.reload()
    }

    override fun shouldBeAvailable(project: Project): Boolean = SpecgateSettings.of(project).isSpecgateProject
}

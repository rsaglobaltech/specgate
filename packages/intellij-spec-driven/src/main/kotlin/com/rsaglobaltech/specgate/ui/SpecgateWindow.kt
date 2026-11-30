package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.startup.ProjectActivity
import com.intellij.openapi.wm.ToolWindowManager
import com.rsaglobaltech.specgate.settings.SpecgateSettings

/** The Specgate tool window from outside it: its badge, and moving between its tabs. */
object SpecgateWindow {
    const val ID = "Specgate"

    /** Opens the window on the tab that holds a `T`, then hands it over. */
    inline fun <reified T> inTab(project: Project, crossinline then: (T) -> Unit = {}) {
        val window = ToolWindowManager.getInstance(project).getToolWindow(ID) ?: return
        window.activate {
            val content = window.contentManager.contents.firstOrNull { it.component is T } ?: return@activate
            window.contentManager.setSelectedContent(content, true)
            then(content.component as T)
        }
    }

    /** Selects a question by its list key (from the gutter). */
    fun select(project: Project, key: String) = inTab<QuestionsPanel>(project) { it.select(key) }

    fun answerFor(project: Project, requirement: String) = inTab<QuestionsPanel>(project) { it.selectBlocking(requirement) }

    fun showRequirement(project: Project, requirement: String) = inTab<RequirementsPanel>(project) { it.select(requirement) }

    fun showChange(project: Project, change: String) = inTab<ChangesPanel>(project) { it.select(change) }

    fun archive(project: Project, change: String) = inTab<ChangesPanel>(project) { it.archive(change) }

    fun runGate(project: Project) = inTab<GatePanel>(project) { it.run() }

    fun implement(project: Project, requirement: String) = inTab<HarnessPanel>(project) { it.prepare(requirement) }

    /** The harness's branch, to review and merge; false without the Git plugin. */
    fun showBranch(project: Project, branch: String): Boolean {
        if (com.rsaglobaltech.specgate.git.HarnessGit.of(project) == null) return false
        inTab<BranchesPanel>(project) { it.select(branch) }
        return true
    }

    /**
     * A dot on the icon while a question waits for an answer, and the count in
     * the stripe's title, so it shows with the window closed.
     */
    fun updateBadge(project: Project) {
        val window = ToolWindowManager.getInstance(project).getToolWindow(ID) ?: return
        val q = ProjectStore.of(project).questions
        window.setIcon(if (q != null && q.open.isNotEmpty()) SpecgateIcons.ToolWindowDot else SpecgateIcons.ToolWindow)
        window.stripeTitle = Rows.stripeTitle(q)
    }

    /** Loads the project when it opens, for the badge and the gutter. */
    class Startup : ProjectActivity {
        override suspend fun execute(project: Project) {
            if (!SpecgateSettings.of(project).isSpecgateProject) return
            val store = ProjectStore.of(project)
            project.messageBus.connect(store).subscribe(ProjectStore.TOPIC, object : ProjectStore.Listener {
                override fun changed() {
                    updateBadge(project)
                    GutterMarks.refreshAll(project)
                }
            })
            ApplicationManager.getApplication().invokeLater({ if (store.last == null) store.reload() }, project.disposed)
        }
    }
}

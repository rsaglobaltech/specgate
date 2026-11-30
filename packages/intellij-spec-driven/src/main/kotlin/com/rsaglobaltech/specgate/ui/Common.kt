package com.rsaglobaltech.specgate.ui

import com.intellij.icons.AllIcons
import com.intellij.notification.NotificationGroupManager
import com.intellij.notification.NotificationType
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.fileEditor.FileDocumentManager
import com.intellij.openapi.fileEditor.OpenFileDescriptor
import com.intellij.openapi.options.ShowSettingsUtil
import com.intellij.openapi.progress.ProgressIndicator
import com.intellij.openapi.progress.Task
import com.intellij.openapi.project.DumbAwareAction
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.LocalFileSystem
import com.intellij.openapi.vfs.VfsUtil
import com.intellij.openapi.vfs.VirtualFile
import com.intellij.ui.OnePixelSplitter
import com.intellij.ui.ScrollPaneFactory
import com.intellij.ui.dsl.builder.Cell
import com.intellij.ui.dsl.builder.Panel
import com.intellij.util.ui.JBFont
import com.intellij.util.ui.JBUI
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.SpecgateCli
import com.rsaglobaltech.specgate.settings.SpecgateConfigurable
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import java.awt.BorderLayout
import java.awt.Dimension
import java.awt.Rectangle
import java.io.File
import javax.swing.JButton
import javax.swing.JComponent
import javax.swing.JPanel
import javax.swing.Scrollable
import javax.swing.SwingConstants

/**
 * Runs one CLI command for a button: saves open documents first, so the CLI
 * never writes under an unsaved edit; runs it in the background with a
 * Cancel; refreshes what it wrote; reloads the store.
 */
class Commands(private val project: Project) {
    private val settings = SpecgateSettings.of(project)

    fun <T> run(
        title: String,
        work: (SpecgateCli) -> Outcome<T>,
        vararg touched: String?,
        cancellable: Boolean = false,
        failed: (Outcome.Failed) -> Unit = { notifyFailure(it) },
        done: (T) -> Unit,
    ) {
        // A button's listener runs on the EDT without the write-intent lock
        // (2025.1+), which saving needs; an invokeLater runnable holds it.
        ApplicationManager.getApplication().invokeLater({
            FileDocumentManager.getInstance().saveAllDocuments()
            object : Task.Backgroundable(project, title, cancellable) {
                private var outcome: Outcome<T>? = null

                override fun run(indicator: ProgressIndicator) {
                    indicator.isIndeterminate = true
                    outcome = settings.cli()?.let(work)
                        ?: Outcome.Failed("specgate was not found.", "Set its path in Settings | Tools | Specgate.")
                }

                override fun onSuccess() {
                    when (val o = outcome) {
                        is Outcome.Ok -> {
                            refresh(*touched)
                            done(o.value)
                            ProjectStore.of(project).reload()
                        }
                        is Outcome.Failed -> if (o.code != "cancelled") failed(o)
                        null -> Unit
                    }
                }
            }.queue()
        }, project.disposed)
    }

    fun notifyFailure(o: Outcome.Failed) =
        notify(o.message + (o.fix?.let { "<br><i>$it</i>" } ?: ""), NotificationType.ERROR)

    fun notify(message: String, type: NotificationType = NotificationType.INFORMATION) {
        NotificationGroupManager.getInstance().getNotificationGroup("Specgate")
            .createNotification(message, type)
            .notify(project)
    }

    fun file(relative: String?): VirtualFile? {
        val root = settings.projectRoot ?: return null
        return relative?.let { LocalFileSystem.getInstance().refreshAndFindFileByIoFile(File(root, it)) }
    }

    fun exists(relative: String?): Boolean {
        val root = settings.projectRoot ?: return false
        return relative != null && File(root, relative).isFile
    }

    /** Opens a project file at a 1-based line; a missing file says so. */
    fun open(relative: String?, line: Int? = null) {
        val file = file(relative)
        if (file == null) {
            notify("${relative ?: "The file"} does not exist yet.", NotificationType.WARNING)
            return
        }
        OpenFileDescriptor(project, file, ((line ?: 1) - 1).coerceAtLeast(0), 0).navigate(true)
    }

    /** Opens a file at the first line that names `id`, as a word. */
    fun openAt(relative: String, id: String) {
        val f = file(relative) ?: return open(relative)
        val lines = String(f.contentsToByteArray(), f.charset).lines()
        open(relative, Rows.lineOf(lines, id, null)?.plus(1))
    }

    private fun refresh(vararg relative: String?) {
        val files = relative.filterNotNull().mapNotNull(::file)
        if (files.isNotEmpty()) VfsUtil.markDirtyAndRefresh(true, false, false, *files.toTypedArray())
    }
}

/** A list above the item it selects: a side tool window is narrow, and a sentence needs its width. */
fun splitView(list: JComponent, detail: JComponent, key: String, proportion: Float = 0.45f): JComponent =
    OnePixelSplitter(true, key, proportion).apply {
        firstComponent = ScrollPaneFactory.createScrollPane(list, true)
        secondComponent = ScrollPaneFactory.createScrollPane(detail, true)
    }

/** Takes the viewport's width, so text wraps instead of running off to the right. */
class WidthTracking : JPanel(BorderLayout()), Scrollable {
    init {
        border = JBUI.Borders.empty(8, 12)
    }

    fun set(content: JComponent) {
        removeAll()
        add(content, BorderLayout.NORTH)
        revalidate()
        repaint()
    }

    override fun getPreferredScrollableViewportSize(): Dimension = preferredSize
    override fun getScrollableUnitIncrement(r: Rectangle, o: Int, d: Int) = JBUI.scale(16)
    override fun getScrollableBlockIncrement(r: Rectangle, o: Int, d: Int) =
        if (o == SwingConstants.VERTICAL) r.height else r.width
    override fun getScrollableTracksViewportWidth() = true
    override fun getScrollableTracksViewportHeight() = false
}

/** The item's id in bold, and beside it what it holds up. */
fun Panel.title(id: String, aside: String, icon: javax.swing.Icon? = null) {
    row {
        if (icon != null) icon(icon).gap(com.intellij.ui.dsl.builder.RightGap.SMALL)
        label(id).applyToComponent { font = JBFont.h4().asBold() }
        comment(aside)
    }
}

/** The one action a view leads with, in the brand's orange (BrandButtonUI). */
fun <T : JButton> Cell<T>.primary(): Cell<T> = applyToComponent { BrandButtonUI.install(this) }

fun escape(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

/** Escaped, with the CLI's `backticks` as code. */
fun rich(s: String) = escape(s).replace(Regex("`([^`]+)`"), "<code>$1</code>")

class RefreshAction(private val reload: () -> Unit) :
    DumbAwareAction("Refresh", "Ask specgate again", AllIcons.Actions.Refresh) {
    override fun actionPerformed(e: AnActionEvent) = reload()
    override fun getActionUpdateThread() = ActionUpdateThread.EDT
}

class SettingsAction(private val project: Project) :
    DumbAwareAction("Settings", "Where the specgate CLI is", AllIcons.General.Settings) {
    override fun actionPerformed(e: AnActionEvent) =
        ShowSettingsUtil.getInstance().showSettingsDialog(project, SpecgateConfigurable::class.java)
    override fun getActionUpdateThread() = ActionUpdateThread.EDT
}

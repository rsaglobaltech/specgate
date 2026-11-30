package com.rsaglobaltech.specgate.ui

import com.intellij.openapi.Disposable
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.components.Service
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFileManager
import com.intellij.openapi.vfs.newvfs.BulkFileListener
import com.intellij.openapi.vfs.newvfs.events.VFileEvent
import com.intellij.util.Alarm
import com.intellij.util.messages.Topic
import com.rsaglobaltech.specgate.cli.Changes
import com.rsaglobaltech.specgate.cli.GateRun
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.cli.ProjectStatus
import com.rsaglobaltech.specgate.cli.Questions
import com.rsaglobaltech.specgate.cli.SpecgateCli
import com.rsaglobaltech.specgate.settings.SpecgateListener
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import java.util.concurrent.CompletableFuture

/** What the CLI last said about the project, one answer per command. */
data class Snapshot(
    val questions: Outcome<Questions>,
    val status: Outcome<ProjectStatus>,
    val changes: Outcome<Changes>,
    val gate: Outcome<GateRun?>,
)

/**
 * The project's last `questions`, `status`, `change list` and `check --last`,
 * shared by every tab, the badge and the gutter: the CLI runs once per change
 * on disk however many places show the result. The four run side by side.
 */
@Service(Service.Level.PROJECT)
class ProjectStore(private val project: Project) : Disposable {
    private val settings = SpecgateSettings.of(project)
    private val alarm = Alarm(Alarm.ThreadToUse.SWING_THREAD, this)
    private var loading = false
    private var again = false

    /** Null until the CLI first answered. Read and written on the EDT. */
    var last: Snapshot? = null
        private set

    /** For tests: what the CLI would have said, without running it. */
    @org.jetbrains.annotations.TestOnly
    internal fun seed(s: Snapshot) {
        last = s
    }

    val questions: Questions? get() = (last?.questions as? Outcome.Ok)?.value
    val status: ProjectStatus? get() = (last?.status as? Outcome.Ok)?.value
    val changes: Changes? get() = (last?.changes as? Outcome.Ok)?.value

    init {
        val bus = project.messageBus.connect(this)
        bus.subscribe(VirtualFileManager.VFS_CHANGES, object : BulkFileListener {
            override fun after(events: List<VFileEvent>) {
                if (events.any { touchesSpecs(it.path) }) scheduleReload()
            }
        })
        bus.subscribe(SpecgateListener.TOPIC, SpecgateListener { reload() })
    }

    /**
     * What `status` reads: the specification, the scenarios and the tests
     * that name requirements. A save anywhere else changes nothing it says.
     */
    private fun touchesSpecs(path: String): Boolean {
        val root = settings.projectRoot?.path?.replace('\\', '/') ?: return false
        val p = path.replace('\\', '/')
        if (!p.startsWith("$root/")) return false
        val rel = p.removePrefix("$root/")
        if (IGNORED.any { rel.startsWith(it) || rel.contains("/$it") }) return false
        return rel.startsWith("docs/specs/") || rel.startsWith("features/") || rel == "spec.md" ||
            TEST.containsMatchIn(rel)
    }

    private fun scheduleReload() {
        alarm.cancelAllRequests()
        alarm.addRequest(::reload, 600)
    }

    /** Asks the CLI again; a reload asked while one runs follows it. Call on the EDT. */
    fun reload() {
        if (loading) {
            again = true
            return
        }
        loading = true
        project.messageBus.syncPublisher(TOPIC).loading(true)
        // Finding the CLI reads the shell's environment and the disk: off the UI thread.
        ApplicationManager.getApplication().executeOnPooledThread {
            val snapshot = load(settings.cli())
            ApplicationManager.getApplication().invokeLater({
                loading = false
                last = snapshot
                project.messageBus.syncPublisher(TOPIC).loading(false)
                project.messageBus.syncPublisher(TOPIC).changed()
                if (again) {
                    again = false
                    reload()
                }
            }, project.disposed)
        }
    }

    private fun load(cli: SpecgateCli?): Snapshot {
        if (cli == null) {
            val missing = Outcome.Failed(
                "specgate was not found in node_modules/.bin or PATH.",
                "Install it with npm i -D @rsaglobaltech/specgate, or set its path in Settings | Tools | Specgate.",
            )
            return Snapshot(missing, missing, missing, missing)
        }
        val app = ApplicationManager.getApplication()
        fun <T> async(call: () -> Outcome<T>): CompletableFuture<Outcome<T>> {
            val f = CompletableFuture<Outcome<T>>()
            app.executeOnPooledThread { f.complete(call()) }
            return f
        }
        val questions = async(cli::questions)
        val status = async(cli::status)
        val changes = async(cli::changes)
        val gate = async(cli::lastCheck)
        return Snapshot(questions.get(), status.get(), changes.get(), gate.get())
    }

    override fun dispose() = Unit

    interface Listener {
        fun changed()
        fun loading(busy: Boolean) {}
    }

    companion object {
        @JvmField
        val TOPIC: Topic<Listener> = Topic.create("Specgate project", Listener::class.java)

        private val IGNORED = listOf("node_modules/", ".git/", ".harness/", "build/", "dist/", "target/", ".idea/", "out/")
        private val TEST = Regex("""(^|/)(tests?|__tests__|spec)/|[._-](test|spec)\.[a-z]+$|Tests?\.[a-z]+$""")

        fun of(project: Project): ProjectStore = project.getService(ProjectStore::class.java)
    }
}

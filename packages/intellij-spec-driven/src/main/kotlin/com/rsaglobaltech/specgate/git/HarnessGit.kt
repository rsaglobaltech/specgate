package com.rsaglobaltech.specgate.git

import com.intellij.openapi.Disposable
import com.intellij.openapi.components.serviceOrNull
import com.intellij.openapi.project.Project
import com.rsaglobaltech.specgate.cli.Outcome

/**
 * The harness's branches, through the IDE's own Git: what each one holds, and
 * merging it. Git is git's: specgate writes the branches and the plugin does
 * not ask the CLI about them. Its implementation needs the Git plugin, an
 * optional dependency (specgate-git.xml): without it [of] is null and the
 * Branches tab is not shown.
 */
interface HarnessGit {
    /** Every `harness/REQ-NNN` branch against the current one. Runs git: call it off the EDT. */
    fun branches(): Outcome<Branches>

    /** The commit HEAD is at, off the EDT. */
    fun head(): String?

    /** Merges into the current branch with the IDE's merge: its conflict and local-changes dialogs included. EDT. */
    fun merge(branch: String)

    /** `git merge --abort`, off the EDT. */
    fun abortMerge(): Outcome<Unit>

    /** `git reset --keep <commit>`: back to before a merge, keeping local changes. Off the EDT. */
    fun undoMerge(to: String): Outcome<Unit>

    /** The IDE's delete, which asks before deleting work that is not merged. EDT. */
    fun deleteBranch(branch: String)

    /** The Git log with the current branch and this one, as a graph. EDT. */
    fun showLog(branch: String)

    /** The IDE's branch comparison: commits and files. EDT. */
    fun compare(branch: String)

    /** One file's diff from where the branch left the current one, off the EDT; it shows the viewer itself. */
    fun showFileDiff(branch: String, path: String)

    /** The IDE's conflict resolver, for the project `from` is in. EDT. */
    fun resolveConflicts(from: javax.swing.JComponent)

    /** Called on the EDT after any change to the repository: a commit, a merge, a checkout. */
    fun onChange(parent: Disposable, listener: () -> Unit)

    companion object {
        fun of(project: Project): HarnessGit? = project.serviceOrNull<HarnessGit>()
    }
}

/** The current branch, and the harness's branches against it. */
data class Branches(
    /** The branch merges go into; null on a detached HEAD. */
    val base: String?,
    /** A merge stopped on conflicts. */
    val merging: Boolean,
    val conflicts: List<String>,
    val list: List<HarnessBranch>,
)

data class HarnessBranch(
    val name: String,
    /** REQ-NNN, from `harness/REQ-NNN`. */
    val requirement: String,
    val verdict: Verdict,
    /** Commits the current branch does not have, newest first. */
    val commits: List<Commit>,
    val files: List<FileStat>,
    /** Already in the current branch. */
    val merged: Boolean,
)

/** What the harness said of the branch's work, in its last commit's subject. */
enum class Verdict { PASSED, FAILED, UNVERIFIED, UNKNOWN }

data class Commit(val hash: String, val subject: String, val author: String, val time: Long)

/** Lines added and removed; -1 for a binary file. */
data class FileStat(val path: String, val added: Int, val removed: Int)

/** The text git prints, read: pure, so it is tested without git. */
object GitText {
    const val PREFIX = "harness/"

    /** `harness/REQ-003` → REQ-003; other branches are not the harness's. */
    fun requirementOf(branch: String): String? =
        branch.removePrefix(PREFIX).takeIf { branch.startsWith(PREFIX) && Regex("REQ-\\d+").matches(it) }

    /**
     * The harness's commit subjects (scripts/harness/run/attempt.ts):
     * `feat(REQ-003): implement via specgate harness` when it passed,
     * `chore(REQ-003): attempt FAILED the gate — do not merge as is` when not,
     * and UNVERIFIED when no gate could run.
     */
    fun verdictOf(subject: String?): Verdict = when {
        subject == null -> Verdict.UNKNOWN
        subject.contains("FAILED the gate") -> Verdict.FAILED
        subject.contains("UNVERIFIED") -> Verdict.UNVERIFIED
        Regex("^feat\\(REQ-\\d+\\): implement via specgate harness").containsMatchIn(subject) -> Verdict.PASSED
        else -> Verdict.UNKNOWN
    }

    /** `git log --format=%H%x1f%s%x1f%an%x1f%ct`. */
    fun commits(out: String): List<Commit> = out.lineSequence().mapNotNull { line ->
        val p = line.split('\u001f')
        if (p.size < 4 || p[0].isBlank()) null else Commit(p[0], p[1], p[2], p[3].trim().toLongOrNull() ?: 0)
    }.toList()

    /** `git diff --numstat`; a rename keeps its new path. */
    fun numstat(out: String): List<FileStat> = out.lineSequence().mapNotNull { line ->
        val p = line.split('\t')
        if (p.size < 3) null else FileStat(renamed(p[2]), p[0].toIntOrNull() ?: -1, p[1].toIntOrNull() ?: -1)
    }.toList()

    /** `src/{a => b}/x.js` or `a.js => b.js` → the new path. */
    private fun renamed(path: String): String {
        val brace = Regex("\\{([^}]*) => ([^}]*)\\}")
        if (brace.containsMatchIn(path)) return path.replace(brace) { it.groupValues[2] }.replace("//", "/")
        return path.substringAfter(" => ")
    }
}

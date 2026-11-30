package com.rsaglobaltech.specgate.git

import com.intellij.dvcs.repo.Repository
import com.intellij.openapi.Disposable
import com.intellij.openapi.actionSystem.ActionManager
import com.intellij.openapi.actionSystem.ActionPlaces
import com.intellij.openapi.actionSystem.ex.ActionUtil
import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.project.Project
import com.intellij.openapi.vcs.VcsException
import com.intellij.openapi.vcs.changes.actions.diff.ShowDiffAction
import com.intellij.vcs.log.impl.VcsProjectLog
import com.intellij.vcs.log.visible.filters.VcsLogFilterObject
import com.rsaglobaltech.specgate.cli.Outcome
import com.rsaglobaltech.specgate.settings.SpecgateSettings
import git4idea.branch.GitBrancher
import git4idea.changes.GitChangeUtils
import git4idea.commands.Git
import git4idea.commands.GitCommand
import git4idea.commands.GitLineHandler
import git4idea.repo.GitRepository
import git4idea.repo.GitRepositoryChangeListener
import git4idea.repo.GitRepositoryManager
import java.io.File

/** [HarnessGit] over the Git plugin: registered by specgate-git.xml, loaded only with it. */
class GitHarnessGit(private val project: Project) : HarnessGit {
    /** The repository holding the project's root. */
    private fun repo(): GitRepository? {
        val root = SpecgateSettings.of(project).projectRoot?.canonicalFile ?: return null
        return GitRepositoryManager.getInstance(project).repositories
            .filter { root.path.startsWith(File(it.root.path).canonicalPath) }
            .maxByOrNull { it.root.path.length }
    }

    private fun git(repo: GitRepository, command: GitCommand, vararg params: String): Outcome<String> {
        val h = GitLineHandler(project, repo.root, command)
        h.setSilent(true)
        h.addParameters(*params)
        val r = Git.getInstance().runCommand(h)
        return if (r.success()) Outcome.Ok(r.outputAsJoinedString)
        else Outcome.Failed(r.errorOutputAsJoinedString.ifBlank { "git ${command.name()} failed (exit ${r.exitCode})." })
    }

    override fun branches(): Outcome<Branches> {
        val repo = repo() ?: return Outcome.Failed("The project is not in a git repository.")
        val refs = when (val o = git(repo, GitCommand.FOR_EACH_REF, "--format=%(refname:short)", "refs/heads/${GitText.PREFIX}")) {
            is Outcome.Ok -> o.value.lines().map { it.trim() }.filter { GitText.requirementOf(it) != null }
            is Outcome.Failed -> return o
        }
        val merging = repo.state == Repository.State.MERGING
        val conflicts = if (!merging) emptyList()
        else (git(repo, GitCommand.DIFF, "--name-only", "--diff-filter=U") as? Outcome.Ok)?.value?.lines()?.filter { it.isNotBlank() } ?: emptyList()
        val list = refs.map { name ->
            // Its own last commit says what the harness made of it, merged or not.
            val tip = (git(repo, GitCommand.LOG, "-1", "--format=%s", name) as? Outcome.Ok)?.value?.trim()
            val commits = (git(repo, GitCommand.LOG, "--format=%H%x1f%s%x1f%an%x1f%ct", "HEAD..$name") as? Outcome.Ok)
                ?.value?.let(GitText::commits) ?: emptyList()
            val merged = commits.isEmpty() &&
                git(repo, GitCommand.MERGE_BASE, "--is-ancestor", name, "HEAD") is Outcome.Ok
            val files = if (commits.isEmpty()) emptyList()
            else (git(repo, GitCommand.DIFF, "--numstat", "HEAD...$name") as? Outcome.Ok)?.value?.let(GitText::numstat) ?: emptyList()
            HarnessBranch(name, GitText.requirementOf(name)!!, GitText.verdictOf(tip), commits, files, merged)
        }
        return Outcome.Ok(Branches(repo.currentBranchName, merging, conflicts, list))
    }

    override fun head(): String? = repo()?.let { r -> (git(r, GitCommand.REV_PARSE, "HEAD") as? Outcome.Ok)?.value?.trim() }

    override fun merge(branch: String) {
        val repo = repo() ?: return
        val ref = repo.branches.findLocalBranch(branch) ?: return
        GitBrancher.getInstance(project).merge(ref, GitBrancher.DeleteOnMergeOption.NOTHING, listOf(repo))
    }

    override fun abortMerge(): Outcome<Unit> {
        val repo = repo() ?: return Outcome.Failed("No git repository.")
        return when (val o = git(repo, GitCommand.MERGE, "--abort")) {
            is Outcome.Ok -> Outcome.Ok(Unit).also { repo.update() }
            is Outcome.Failed -> o
        }
    }

    override fun undoMerge(to: String): Outcome<Unit> {
        val repo = repo() ?: return Outcome.Failed("No git repository.")
        return when (val o = git(repo, GitCommand.RESET, "--keep", to)) {
            is Outcome.Ok -> Outcome.Ok(Unit).also { repo.update() }
            is Outcome.Failed -> o
        }
    }

    override fun deleteBranch(branch: String) {
        val repo = repo() ?: return
        GitBrancher.getInstance(project).deleteBranch(branch, listOf(repo))
    }

    override fun showLog(branch: String) {
        val base = repo()?.currentBranchName
        VcsProjectLog.getInstance(project).openLogTab(
            VcsLogFilterObject.collection(VcsLogFilterObject.fromBranches(listOfNotNull(base, branch))),
        )
    }

    override fun compare(branch: String) {
        val repo = repo() ?: return
        GitBrancher.getInstance(project).compare(branch, listOf(repo))
    }

    override fun showFileDiff(branch: String, path: String) {
        val repo = repo() ?: return
        val changes = try {
            GitChangeUtils.getThreeDotDiffOrThrow(repo, "HEAD", branch).toList()
        } catch (e: VcsException) {
            return
        }
        val target = File(repo.root.path, path).canonicalPath
        val index = changes.indexOfFirst { c ->
            listOfNotNull(c.afterRevision?.file?.path, c.beforeRevision?.file?.path).any { File(it).canonicalPath == target }
        }
        ApplicationManager.getApplication().invokeLater({
            ShowDiffAction.showDiffForChange(project, changes, index.coerceAtLeast(0))
        }, project.disposed)
    }

    override fun resolveConflicts(from: javax.swing.JComponent) {
        val action = ActionManager.getInstance().getAction("Git.ResolveConflicts") ?: return
        ActionUtil.invokeAction(action, from, ActionPlaces.UNKNOWN, null, null)
    }

    override fun onChange(parent: Disposable, listener: () -> Unit) {
        project.messageBus.connect(parent).subscribe(
            GitRepository.GIT_REPO_CHANGE,
            GitRepositoryChangeListener { ApplicationManager.getApplication().invokeLater(listener, project.disposed) },
        )
    }
}

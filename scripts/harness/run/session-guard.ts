/**
 * What an agent's session did to git itself, undone or refused when it ends
 * (REQ-1000, REQ-1001).
 *
 * Every check on what an agent wrote compares the worktree with its `HEAD`.
 * The agent can move `HEAD` by committing, and can tell the index to ignore a
 * file, so both are put back as the session found them, with every file as it
 * left it. What it changed in the repository's own settings cannot be put back
 * safely — the person's working copy shares them — and until somebody looks at
 * it no git command here can be trusted: it might not see a file, or might run
 * what the agent wrote. So the requirement stops there.
 */

import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { HarnessSettings } from "../../../packages/core/src/domain/HarnessConfig";
import { git, warn } from "./shared";
import { watchWorkingCopy } from "./working-copy";

/** A session changed what decides what git sees or runs. */
export class GitSettingsChanged extends Error {
  constructor(readonly settings: string[]) {
    super(
      `git_settings_changed — the session changed ${settings.join(", ")}. This decides what git ` +
        "sees and runs, here and in your own working copy, so nothing it left can be judged.\n\n" +
        "It was not put back. Look at it, restore it, and run the requirement again; do not merge " +
        "its branch as it is."
    );
  }
}

/** What the sessions in one worktree did, until the attempt's record takes it. */
const commitsMade = new Map<string, number>();
const copyChanged = new Map<string, Set<string>>();
const unsafe = new Set<string>();

export const WORKING_COPY_CODE = "working_copy_changed";

/** The first files of a list, and how many more. */
export const someOf = (files: readonly string[]): string =>
  files.slice(0, 5).join(", ") + (files.length > 5 ? ` and ${files.length - 5} more` : "");

/** Whether a session changed git's settings: no git command is to run there. */
export const gitIsUnsafe = (worktreeDir: string): boolean => unsafe.has(worktreeDir);

/** The commits sessions made in this worktree since this was last asked. */
export function takeSessionCommits(worktreeDir: string): number {
  const n = commitsMade.get(worktreeDir) ?? 0;
  commitsMade.delete(worktreeDir);
  return n;
}

/** What changed in the person's working copy during them, since last asked (REQ-1003). */
export function takeWorkingCopyChanges(worktreeDir: string): string[] {
  const files = [...(copyChanged.get(worktreeDir) ?? [])].sort();
  copyChanged.delete(worktreeDir);
  return files;
}

const digest = (data: Buffer | string) => crypto.createHash("sha256").update(data).digest("hex");

/** Each file under `target`, a file or a folder, with what it holds. */
function filesOf(target: string, name: string, into: Map<string, string>): void {
  const stat = fs.lstatSync(target, { throwIfNoEntry: false });
  if (!stat) return;
  if (stat.isSymbolicLink()) into.set(name, `link ${fs.readlinkSync(target)}`);
  if (fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) {
    for (const entry of fs.readdirSync(target).sort())
      filesOf(path.join(target, entry), `${name}/${entry}`, into);
  } else if (fs.existsSync(target)) {
    into.set(name, `${stat.mode & 0o111 ? "x" : "-"} ${digest(fs.readFileSync(target))}`);
  }
}

/** What in the repository decides what git sees or runs, by name. */
function gitSettings(worktreeDir: string, common: string): Map<string, string> {
  const found = new Map<string, string>();
  // Which repository the worktree is of: a pointer the agent can rewrite too.
  filesOf(path.join(worktreeDir, ".git"), ".git", found);
  for (const name of ["info/exclude", "info/attributes", "hooks"])
    filesOf(path.join(common, name), name, found);
  // Reading the configuration runs nothing. A key may have several values.
  const listed = git(worktreeDir, ["config", "--list", "--includes", "-z"]).stdout || "";
  for (const entry of listed.split("\0")) {
    const cut = entry.indexOf("\n");
    const key = cut < 0 ? entry : entry.slice(0, cut);
    if (/^(core|filter)\./.test(key)) found.set(key, `${found.get(key) ?? ""}${entry}\0`);
  }
  return found;
}

function changedSettings(before: Map<string, string>, after: Map<string, string>): string[] {
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((name) => before.get(name) !== after.get(name))
    .sort();
}

/** Run a git command the rest depends on: failing it, nothing can be judged. */
function must(worktreeDir: string, args: string[]): string {
  const r = git(worktreeDir, args);
  if (r.status !== 0)
    throw new Error(
      `git ${args[0]} failed after the session: ${(r.stderr || r.stdout || "").trim()}`
    );
  return (r.stdout || "").trim();
}

/** The files the person's sparse checkout leaves out of the worktree. */
function leftOut(worktreeDir: string): string[] {
  return (git(worktreeDir, ["ls-files", "-t", "-z"]).stdout || "")
    .split("\0")
    .filter((l) => l.startsWith("S "))
    .map((l) => l.slice(2));
}

/**
 * Take note of the worktree before a session; the function returned is called
 * once it ended, however it ended, before anything reads what it changed.
 * It throws `GitSettingsChanged`, and `gitIsUnsafe` says so from then on.
 */
export function guardSession(
  worktreeDir: string,
  requirement: string,
  /** Where the person works, and the sandbox that keeps the agent out of it, if any. */
  person: { projectDir: string; sandbox?: HarnessSettings["sandbox"] | null }
): () => void {
  const common = path.resolve(worktreeDir, must(worktreeDir, ["rev-parse", "--git-common-dir"]));
  const start = must(worktreeDir, ["rev-parse", "HEAD"]);
  const branch = (git(worktreeDir, ["symbolic-ref", "-q", "HEAD"]).stdout || "").trim();
  const absent = leftOut(worktreeDir);
  const before = gitSettings(worktreeDir, common);
  const copyChanges = person.sandbox ? () => [] : watchWorkingCopy(person.projectDir);

  return () => {
    const changed = changedSettings(before, gitSettings(worktreeDir, common));
    if (changed.length > 0) {
      unsafe.add(worktreeDir);
      throw new GitSettingsChanged(changed);
    }

    const written = copyChanges();
    if (written.length > 0) {
      copyChanged.set(worktreeDir, new Set([...(copyChanged.get(worktreeDir) ?? []), ...written]));
      warn(
        `${requirement}: ${WORKING_COPY_CODE} — during the session ${someOf(written)} changed in ` +
          "your working copy, outside the agent's worktree. If it was not you, it was the agent: look at it"
      );
    }

    // No commit on an orphan branch: nothing to count.
    const counted = git(worktreeDir, ["rev-list", "--count", `${start}..HEAD`]);
    const commits = counted.status === 0 ? Number(counted.stdout.trim()) : 0;
    if (branch) must(worktreeDir, ["symbolic-ref", "HEAD", branch]);
    must(worktreeDir, ["update-ref", ...(branch ? [branch] : ["--no-deref", "HEAD"]), start]);
    // The index anew, and not only reset: a file marked `assume-unchanged` or
    // `skip-worktree` keeps its mark through a reset.
    const index = path.resolve(
      worktreeDir,
      must(worktreeDir, ["rev-parse", "--git-path", "index"])
    );
    fs.rmSync(`${index}.lock`, { force: true });
    fs.rmSync(index, { force: true });
    must(worktreeDir, ["reset", "-q", "--mixed", start]);
    const still = absent.filter((rel) => !fs.existsSync(path.join(worktreeDir, rel)));
    for (let i = 0; i < still.length; i += 500)
      must(worktreeDir, ["update-index", "--skip-worktree", "--", ...still.slice(i, i + 500)]);

    if (commits > 0) {
      commitsMade.set(worktreeDir, (commitsMade.get(worktreeDir) ?? 0) + commits);
      warn(
        `${requirement}: the session made ${commits} commit${commits === 1 ? "" : "s"} — ` +
          "undone, with its files kept: the harness commits the work once it passes"
      );
    }
  };
}

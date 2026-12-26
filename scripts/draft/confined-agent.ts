/**
 * Run an agent on one change, and undo whatever it writes anywhere else.
 *
 * `change author` does the same with a precondition: a clean working tree, so
 * that reverting can only ever discard the agent's own work. That is the
 * safe rule, and on the brief-first path it is the wrong one — the person
 * has just saved `docs/brief.md` and `specgate draft` has just created the
 * change, so the tree is never clean when they reach for `--agent`.
 *
 * So this one remembers instead of refusing. Before the agent runs, it reads
 * every file git already reports as changed or untracked; afterwards, any
 * path outside the change that differs is put back the way it was — a file
 * the person had edited returns to *their* edit, not to the last commit, and
 * a file the agent created is removed. Git is still required: it is how the
 * agent's footprint is found at all.
 */

import { withoutMcp } from "../lib/agent-permission";
import { withPromptFile } from "../../packages/core/src/domain/HarnessRun";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { spawnSync } from "node:child_process";
import { isInScope } from "../../packages/core/src/domain/AuthoringScope";
import { removeTempFile } from "../lib/temp-file";
import { runWithDeadline } from "../lib/run-with-deadline";
import { agentTimeoutSeconds, timedOutMessage } from "../lib/agent-timeout";

export interface ConfinedRun {
  ok: boolean;
  /** Why it did not run, or how the agent failed. */
  problem?: "no_git" | "agent_failed" | "agent_timed_out";
  detail?: string;
  wrote: string[];
  reverted: string[];
  /**
   * Where what was put back is kept, relative to the project (REQ-248): a
   * person may have edited one of those files while the agent ran.
   */
  kept?: string;
}

/**
 * Where what an undo removed is kept: inside the repository's git folder, so
 * the working tree is left exactly as it was and nothing new shows in status.
 */
/**
 * Where each draft's agent marks when it runs (REQ-652): inside git's own
 * folder, so no status ever shows it. One file per change: its pid, when its
 * agent started and, once done, when it ended.
 */
function draftingDir(projectDir: string): string {
  return path.join(
    projectDir,
    undoneDir(projectDir).replace(/specgate-undone$/, "specgate-drafting")
  );
}

interface DraftingMark {
  pid: number;
  started: number;
  ended?: number;
}

/**
 * The other changes whose agent ran at some time between `since` and now
 * (REQ-652): their folders are theirs, so this run neither keeps nor undoes
 * what changes in them. A mark with no end whose process is gone still counts:
 * what it left is the person's to look at, not this run's to undo.
 */
function othersDrafting(projectDir: string, own: string, since: number): Set<string> {
  const dir = draftingDir(projectDir);
  const out = new Set<string>();
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    const id = f.slice(0, -".json".length);
    if (id === own) continue;
    try {
      const m = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as DraftingMark;
      if ((m.ended ?? Date.now()) >= since) out.add(id);
    } catch {
      // A mark half written: its draft is running, so it counts.
      out.add(id);
    }
  }
  return out;
}

function markDrafting(projectDir: string, changeId: string, mark: DraftingMark): void {
  const dir = draftingDir(projectDir);
  fs.mkdirSync(dir, { recursive: true });
  // Marks a day old are of runs long done: dropped as the folder is written.
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (Date.now() - fs.statSync(full).mtimeMs > 86_400_000) fs.rmSync(full, { force: true });
  }
  fs.writeFileSync(path.join(dir, `${changeId}.json`), JSON.stringify(mark));
}

const CHANGE_OF = /^docs\/specs\/changes\/([^/]+)\//;

function undoneDir(projectDir: string): string {
  const r = spawnSync("git", ["-C", projectDir, "rev-parse", "--git-dir"], { encoding: "utf8" });
  const gitDir = String(r.stdout || ".git").trim() || ".git";
  const abs = path.resolve(projectDir, gitDir);
  const rel = path.relative(projectDir, abs).split(path.sep).join("/");
  return `${rel || ".git"}/specgate-undone`;
}

/** Every path git sees as changed or untracked, one file per entry. */
function dirtyPaths(projectDir: string): string[] | null {
  const r = spawnSync(
    "git",
    ["-C", projectDir, "status", "--porcelain", "--untracked-files=all", "-z"],
    { encoding: "utf8" }
  );
  if (r.status !== 0) return null;
  const out: string[] = [];
  const parts = String(r.stdout).split("\0").filter(Boolean);
  for (let i = 0; i < parts.length; i += 1) {
    const code = parts[i].slice(0, 2);
    out.push(parts[i].slice(3));
    // A rename carries its old path as the next entry.
    if (code[0] === "R" || code[0] === "C") i += 1;
  }
  return out;
}

/**
 * The command, with the prompt delivered: a `{prompt_file}` placeholder is
 * replaced by a file holding it; otherwise the prompt goes to standard input,
 * which is what `claude -p`, `codex exec -` and most agent CLIs read.
 */
export function agentInvocation(
  command: string,
  promptFile: string
): { command: string; stdin: boolean } {
  return command.includes("{prompt_file}")
    ? { command: withPromptFile(command, promptFile), stdin: false }
    : { command, stdin: true };
}

/**
 * `claude -p` cannot write a file without permission, and in print mode there
 * is nobody to grant it: it answers "Want to grant permission…?" and exits, and
 * the draft comes back empty (#103). Specgate already undoes every write outside
 * the draft, so edit permission is safe to give — it is added when the command
 * carries no permission flag of its own.
 */
export function withWritePermission(command: string): { command: string; added: boolean } {
  const isClaudePrint = /^\s*claude\b/.test(command) && /(^|\s)(-p|--print)(\s|$)/.test(command);
  const hasOwn =
    /--permission-mode|--allowedTools|--allowed-tools|--dangerously-skip-permissions/.test(command);
  // REQ-650: the person's MCP servers are not the draft's, and slow every call.
  return isClaudePrint && !hasOwn
    ? { command: withoutMcp(afterClaude(command, "--permission-mode acceptEdits")), added: true }
    : { command: withoutMcp(command), added: false };
}

/**
 * A flag for Claude Code, right after `claude`: the command `harness init`
 * writes pipes into `specgate harness events`, and a flag appended to the line
 * would be that command's, not Claude's (#530, REQ-616).
 */
function afterClaude(command: string, flag: string): string {
  const at = /^\s*claude/.exec(command)?.[0].length ?? 0;
  return `${command.slice(0, at)} ${flag}${command.slice(at)}`;
}

/**
 * Claude Code edits only inside the folder it runs in, and the agent runs in
 * the project: a brief kept outside it (REQ-488) is reachable once its folder
 * is added with `--add-dir`. Other agents are left as they are.
 */
export function withOutsideDir(command: string, dir: string): string {
  const isClaudePrint = /^\s*claude\b/.test(command) && /(^|\s)(-p|--print)(\s|$)/.test(command);
  return isClaudePrint && !/--add-dir\b/.test(command)
    ? afterClaude(command, `--add-dir "${dir}"`)
    : command;
}

/** The fix to suggest when an agent ran and wrote nothing (#103). */
export const NO_WRITE_HINT =
  "If the agent asked for permission to write, it had none: give it edit permission " +
  '(Claude Code: --agent "claude -p --permission-mode acceptEdits"; others: their auto-approve flag).';

export function runConfinedAgent(o: {
  projectDir: string;
  /** Names the run (the prompt file); also the scope unless `allowed` is given. */
  changeId: string;
  /** The paths the agent may write. Default: the change's own folder. */
  allowed?: (relativePath: string) => boolean;
  command: string;
  prompt: string;
  /** Where the agent's own output goes: the terminal, or captured for --json. */
  showOutput: boolean;
}): ConfinedRun {
  const inScope = o.allowed || ((rel: string) => isInScope(rel, o.changeId));
  const before = dirtyPaths(o.projectDir);
  if (before === null) return { ok: false, problem: "no_git", wrote: [], reverted: [] };
  // A draft marks when its agent runs, so another draft at the same time leaves it alone (REQ-652).
  const started = Date.now();
  const drafting = !o.allowed;
  if (drafting) markDrafting(o.projectDir, o.changeId, { pid: process.pid, started });
  let others = othersDrafting(o.projectDir, o.changeId, started);
  const theirs = (rel: string) => others.has(CHANGE_OF.exec(rel)?.[1] ?? "");

  // What the person had, outside the change, before the agent touched anything.
  const saved = new Map<string, Buffer | null>();
  for (const rel of before) {
    if (inScope(rel) || theirs(rel)) continue;
    const full = path.join(o.projectDir, rel);
    saved.set(
      rel,
      fs.existsSync(full) && fs.statSync(full).isFile() ? fs.readFileSync(full) : null
    );
  }

  const promptFile = path.join(os.tmpdir(), `specgate-draft-${o.changeId}-${Date.now()}.md`);
  fs.writeFileSync(promptFile, o.prompt, "utf8");
  let agent;
  try {
    const call = agentInvocation(o.command, promptFile);
    // REQ-857: under a deadline that ends the agent and everything it started.
    agent = runWithDeadline(call.command, {
      cwd: o.projectDir,
      timeoutMs: agentTimeoutSeconds() * 1000,
      maxBuffer: 64 * 1024 * 1024,
      ...(call.stdin ? { stdinFile: promptFile } : {}),
      // Shown, the agent talks in the same stream as the command around it, so
      // its lines land in order. In --json mode it is captured: stdout is one
      // document and nothing else.
      show: o.showOutput,
      live: { label: "The agent works", key: o.command },
    });
  } finally {
    removeTempFile(promptFile);
  }

  if (drafting)
    markDrafting(o.projectDir, o.changeId, { pid: process.pid, started, ended: Date.now() });
  // The drafts that ran while this agent did, ended or not.
  others = othersDrafting(o.projectDir, o.changeId, started);
  const after = dirtyPaths(o.projectDir) || [];
  const wrote: string[] = [];
  const reverted: string[] = [];
  // Before a file is put back, what it held is kept (REQ-248).
  const runDir = `${undoneDir(o.projectDir)}/${new Date().toISOString().replace(/[:.]/g, "-")}`;
  let keptAny = false;
  const keep = (rel: string) => {
    const full = path.join(o.projectDir, rel);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return;
    const dest = path.join(o.projectDir, runDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(full, dest);
    keptAny = true;
  };
  for (const rel of after) {
    if (inScope(rel)) {
      if (!before.includes(rel)) wrote.push(rel);
      continue;
    }
    if (theirs(rel)) continue;
    const full = path.join(o.projectDir, rel);
    if (saved.has(rel)) {
      // Present: `saved.has(rel)` was just checked. Null means "did not exist".
      const was = saved.get(rel) as Buffer | null;
      const now = fs.existsSync(full) && fs.statSync(full).isFile() ? fs.readFileSync(full) : null;
      if (was === null && now === null) continue;
      if (was !== null && now !== null && was.equals(now)) continue;
      keep(rel);
      if (was === null) fs.rmSync(full, { recursive: true, force: true });
      else fs.writeFileSync(full, was);
      reverted.push(rel);
    } else {
      // Clean before, changed now: the agent did it.
      const tracked =
        spawnSync("git", ["-C", o.projectDir, "ls-files", "--error-unmatch", "--", rel], {
          encoding: "utf8",
        }).status === 0;
      keep(rel);
      if (tracked) spawnSync("git", ["-C", o.projectDir, "checkout", "--", rel]);
      else fs.rmSync(full, { recursive: true, force: true });
      reverted.push(rel);
    }
  }
  // A file the person had changed and the agent deleted is gone from `after`.
  for (const [rel, was] of saved) {
    if (was === null || after.includes(rel) || theirs(rel)) continue;
    const full = path.join(o.projectDir, rel);
    if (!fs.existsSync(full)) {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, was);
      reverted.push(rel);
    }
  }

  const kept = keptAny ? runDir : undefined;
  if ((agent.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
    return {
      ok: false,
      problem: "agent_timed_out",
      detail: timedOutMessage(agentTimeoutSeconds()),
      wrote,
      reverted,
      kept,
    };
  }
  if (agent.status !== 0) {
    const tail = `${agent.stdout || ""}${agent.stderr || ""}`.trim().slice(-500);
    return {
      ok: false,
      problem: "agent_failed",
      detail: `exited ${agent.status ?? "on a signal"}${tail ? `: ${tail}` : ""}`,
      wrote,
      reverted,
      kept,
    };
  }
  return { ok: true, wrote, reverted, kept };
}

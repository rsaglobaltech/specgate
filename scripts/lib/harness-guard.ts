import * as fs from "node:fs";
import { killTree } from "./kill-tree";
import { isSameProcess } from "./process-start";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { warning, type Diagnostic } from "../../packages/core/src/domain/Diagnostic";

/**
 * What keeps a long harness run from hurting itself (REQ-184..186): copies
 * that leave build caches behind, a disk that fills up, an order nobody asked
 * for, old branches in the way, and two runs in one working copy.
 */

/**
 * The files a copy of the project needs: everything git tracks or would track,
 * relative to `dir`. Build caches, dependencies and test output are ignored by
 * the project and stay out — the in-flight copy of a web app carried its whole
 * `.next/cache` until the disk was full (REQ-184). `null` outside a git
 * repository.
 */
export function copyableFiles(dir: string): string[] | null {
  const r = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: dir,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (r.status !== 0) return null;
  return [...new Set(r.stdout.split("\0").filter(Boolean))].filter((f) =>
    fs.existsSync(path.join(dir, f))
  );
}

const GB = 1024 ** 3;
const gb = (n: number) => `${Math.round((n / GB) * 10) / 10} GB`;

/** The free space under `dir`, in bytes; `null` when the platform cannot say. */
export function freeBytes(dir: string): number | null {
  try {
    const st = fs.statfsSync(dir);
    return Number(st.bavail) * Number(st.bsize);
  } catch {
    return null;
  }
}

/** The free space a requirement needs before it starts: 2 GB, or SPECGATE_HARNESS_MIN_FREE_GB. */
export function minFreeBytes(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.SPECGATE_HARNESS_MIN_FREE_GB);
  return (Number.isFinite(n) && n >= 0 ? n : 2) * GB;
}

/** Why a requirement should not start for lack of disk, or `null` when there is room. */
export function lowDiskMessage(free: number | null, min: number, where: string): string | null {
  if (free === null || free >= min) return null;
  return (
    `only ${gb(free)} free on ${where}; a requirement needs at least ${gb(min)} ` +
    `(a worktree, its dependencies and its build). Free some space and re-run; ` +
    `SPECGATE_HARNESS_MIN_FREE_GB changes the threshold.`
  );
}

/** The requirements in the order `--req` gave them; the plan's order without it (REQ-185). */
export function orderAsGiven<T extends { requirement: string }>(
  pending: T[],
  given: string[]
): T[] {
  if (given.length === 0) return pending;
  const at = new Map(given.map((id, i) => [id, i]));
  return [...pending].sort(
    (a, b) => (at.get(a.requirement) ?? Infinity) - (at.get(b.requirement) ?? Infinity)
  );
}

/**
 * What to do with a requirement's branch before it runs (REQ-185). A branch
 * already merged into the one the run starts from holds nothing that would be
 * lost: it is recreated, as `--force` would, without asking for `--force` —
 * with `--resume` too, which would build on a base already left behind (REQ-972).
 */
export function existingBranchAction(b: {
  exists: boolean;
  merged: boolean;
  resume: boolean;
  force: boolean;
}): "new" | "resume" | "recreate" | "skip" {
  if (!b.exists) return "new";
  if (b.force || b.merged) return "recreate";
  if (b.resume) return "resume";
  return "skip";
}

/**
 * Whether a requirement's branch holds work and all of it is already in
 * `base` (REQ-185). A branch with no commit of its own does not count: an
 * interrupted attempt leaves one, with its work in a worktree still to resume.
 */
export function branchMergedInto(projectDir: string, branch: string, base: string): boolean {
  const run = (...args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const tip = run("rev-parse", "--verify", "--quiet", branch).stdout.trim();
  if (!tip) return false;
  if (run("merge-base", "--is-ancestor", tip, base).status !== 0) return false;
  // On the base's own line, the tip is a commit the base already had: the
  // branch made nothing. Merged work reaches the base through a merge.
  const line = new Set(run("rev-list", "--first-parent", base).stdout.split("\n"));
  if (line.has(tip)) return false;
  return !run("worktree", "list", "--porcelain").stdout.includes(`branch refs/heads/${branch}`);
}

// Beside the events, which git ignores: a lock that showed as an untracked
// file made the run's own workers refuse a working tree that was not clean.
const LOCK = path.join(".harness", "events", "run.lock");

export interface RunLock {
  pid: number;
  started: number;
  /** REQ-593: when the lock was written, in milliseconds — to tell a reused pid. */
  startedMs?: number;
  reqs: string[];
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** The run holding the working copy, or `null` when none does (a lock whose process is gone does not count). */
export function runLockHolder(projectDir: string): RunLock | null {
  try {
    const lock = JSON.parse(fs.readFileSync(path.join(projectDir, LOCK), "utf8")) as RunLock;
    if (!Number.isInteger(lock.pid) || !alive(lock.pid)) return null;
    // REQ-593: a live pid another process took over since does not hold it.
    const written = lock.startedMs ?? lock.started * 1000 + 999;
    return isSameProcess(lock.pid, written) ? lock : null;
  } catch {
    return null;
  }
}

/**
 * Take the working copy for this run (REQ-186): the post-merge gate runs in it,
 * and a second run, or tests started by hand, sharing it broke that gate and
 * undid a merge whose attempt had passed. Returns the release, or `null` when
 * another live run holds it.
 */
export function acquireRunLock(projectDir: string, reqs: string[]): (() => void) | null {
  if (runLockHolder(projectDir)) return null;
  const file = path.join(projectDir, LOCK);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const ignore = path.join(path.dirname(file), ".gitignore");
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, "*\n", "utf8");
  const now = Date.now();
  const lock: RunLock = { pid: process.pid, started: Math.floor(now / 1000), startedMs: now, reqs };
  // REQ-578: created only if absent, so two runs that start together cannot both
  // take it. A lock left by a run that is gone is moved aside first — by one of
  // them: the rename succeeds once.
  const create = (): boolean => {
    try {
      fs.writeFileSync(file, JSON.stringify(lock), { encoding: "utf8", flag: "wx" });
      return true;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      return false;
    }
  };
  if (!create()) {
    if (runLockHolder(projectDir)) return null;
    try {
      fs.renameSync(file, `${file}.stale-${process.pid}`);
      fs.rmSync(`${file}.stale-${process.pid}`, { force: true });
    } catch {
      /* another run moved it first */
    }
    if (!create()) return null;
  }
  const release = () => {
    try {
      const now = JSON.parse(fs.readFileSync(file, "utf8")) as RunLock;
      if (now.pid === process.pid) fs.rmSync(file, { force: true });
    } catch {
      /* already gone */
    }
  };
  process.once("exit", release);
  return release;
}

/** A request to stop once the requirement in progress ends (REQ-209). */
const STOP = path.join(".harness", "events", "stop");

/** Ask the run working in this project to stop after its current requirement. */
export function requestStop(projectDir: string): void {
  const file = path.join(projectDir, STOP);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${new Date().toISOString()}\n`, "utf8");
}

/** Whether a stop was asked; the request is consumed. */
export function takeStop(projectDir: string): boolean {
  const file = path.join(projectDir, STOP);
  if (!fs.existsSync(file)) return false;
  fs.rmSync(file, { force: true });
  return true;
}

/** What `specgate harness stop --after-current --json` answers, and the API's `harnessStop` (REQ-491, REQ-492). */
export interface StopAnswer {
  stop: {
    requested: boolean;
    /** The run asked to stop: its process, its requirements, when it started (epoch seconds). */
    run: { pid: number; requirements: string[]; startedAt: number } | null;
    /** REQ-583: \`--now\` — the run and every command it started were ended, not asked. */
    now?: boolean;
  };
  status: Diagnostic[];
}

/**
 * Ask the run working in this project to stop once the requirement in progress
 * ends (REQ-491). It never signals a process — the run reads the request
 * between requirements — so nothing platform-specific is killed. With no run
 * holding the working copy, nothing is requested: a request left behind would
 * be the next run's to throw away, and the caller should know there was none.
 */
export function stopAfterCurrent(projectDir: string): StopAnswer {
  const holder = runLockHolder(projectDir);
  if (!holder) {
    return {
      stop: { requested: false, run: null },
      status: [
        warning(
          "harness_not_running",
          "No harness run is working in this project: nothing to stop.",
          {
            fix: "specgate harness run",
          }
        ),
      ],
    };
  }
  requestStop(projectDir);
  return {
    stop: {
      requested: true,
      run: { pid: holder.pid, requirements: [...(holder.reqs || [])], startedAt: holder.started },
    },
    status: [],
  };
}

/**
 * \`specgate harness stop --now\` (REQ-583): end the run working in this project
 * at once — its process and everything it started, its agents among them. The
 * requirement in progress keeps its worktree, so \`harness run --resume\` picks
 * it up; the run's lock goes with its process.
 */
export function stopNow(projectDir: string): StopAnswer {
  const holder = runLockHolder(projectDir);
  if (!holder) return stopAfterCurrent(projectDir);
  killTree(holder.pid);
  return {
    stop: {
      requested: true,
      now: true,
      run: { pid: holder.pid, requirements: [...(holder.reqs || [])], startedAt: holder.started },
    },
    status: [],
  };
}

// REQ-591: a run that pauses between attempts, until a person says go on or stop.
const PAUSED = path.join(".harness", "events", "paused.json");
const CONTINUE = path.join(".harness", "events", "continue");

export interface Pause {
  requirement: string;
  /** The attempt that just failed; the next one waits. */
  attempt: number;
  /** Where it failed, as the report says it. */
  stage: string;
  /** Epoch seconds. */
  since: number;
}

/** The pause the run in this project is waiting at, or null. */
export function pausedAt(projectDir: string): Pause | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(projectDir, PAUSED), "utf8")) as Pause;
  } catch {
    return null;
  }
}

/** Answer a paused run: go on with the next attempt, or stop retrying this requirement. */
export function answerPause(projectDir: string, go: boolean): Pause | null {
  const pause = pausedAt(projectDir);
  if (!pause) return null;
  fs.writeFileSync(path.join(projectDir, CONTINUE), go ? "go\n" : "stop\n", "utf8");
  return pause;
}

/**
 * Wait, synchronously as the attempt loop runs, until a person answers the
 * pause (`specgate harness continue`, or `--stop`), or a stop is asked.
 * Returns whether the next attempt may start.
 */
export function waitAtPause(
  projectDir: string,
  pause: Omit<Pause, "since">,
  pollMs = 500
): boolean {
  const file = path.join(projectDir, PAUSED);
  const answer = path.join(projectDir, CONTINUE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.rmSync(answer, { force: true });
  fs.writeFileSync(
    file,
    JSON.stringify({ ...pause, since: Math.floor(Date.now() / 1000) }),
    "utf8"
  );
  const sleep = new Int32Array(new SharedArrayBuffer(4));
  try {
    for (;;) {
      if (fs.existsSync(answer)) {
        const said = fs.readFileSync(answer, "utf8").trim();
        return said !== "stop";
      }
      // `harness stop --after-current` while paused: this requirement stops here.
      if (fs.existsSync(path.join(projectDir, STOP))) return false;
      Atomics.wait(sleep, 0, 0, pollMs);
    }
  } finally {
    fs.rmSync(file, { force: true });
    fs.rmSync(answer, { force: true });
  }
}

/**
 * live-progress REQ-992…994: the live lines, one place for every command.
 *
 * `liveStep` opens a step, `liveSpawn` runs a command as one (or as part of
 * the one that is open), and `liveStop` takes the lines off the screen. Off a
 * terminal all three do nothing more than the work: `liveSpawn` is `spawnSync`.
 */
import {
  spawn,
  spawnSync,
  type ChildProcess,
  type SpawnSyncOptionsWithStringEncoding,
  type SpawnSyncReturns,
} from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { gitDirOf } from "./last-check";
import { GONE, NOTE, QUIET_MS, STATE, type LiveState } from "./live-drawer";
import { ASCII, COLOR, underTask } from "./ui";

/** A specgate started by another names here the file it is on. */
export const NOTE_VAR = "SPECGATE_LIVE_NOTE";
const DURATIONS = "durations.json";
const KEPT = 100;

/** Whether this process may draw live lines. */
export function liveOn(): boolean {
  const env = process.env;
  return (
    !!process.stdout.isTTY &&
    COLOR > 0 &&
    env.NO_COLOR === undefined &&
    env.TERM !== "dumb" &&
    (!env.CI || env.CI === "false") &&
    !process.argv.includes("--json")
  );
}

interface Step {
  dir: string;
  started: number;
  state: LiveState;
  drawer: ChildProcess;
  noteBefore: string | undefined;
  /** Its command runs beside others, and is the one to show. */
  held?: boolean;
}

let step: Step | null = null;

function writeState(s: Step): void {
  const file = path.join(s.dir, STATE);
  fs.writeFileSync(`${file}.new`, JSON.stringify(s.state));
  fs.renameSync(`${file}.new`, file);
}

const pause = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Whatever this process prints goes where it would have: the lines are taken off first. */
let watching = false;
function watchWrites(): void {
  if (watching) return;
  watching = true;
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream) as (...a: unknown[]) => boolean;
    stream.write = ((...a: unknown[]) => {
      liveStop();
      return write(...a);
    }) as typeof stream.write;
  }
}

/**
 * Open a step. `label` is the row to draw for it, or null when the caller has
 * drawn it and left the cursor on it. One that is open is closed.
 */
export function liveStep(label: string | null): void {
  if (!liveOn()) return;
  liveStop();
  try {
    watchWrites();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-live-"));
    const started = Date.now();
    const state: LiveState = { since: started, last: null, logs: [], label, ascii: ASCII };
    const drawer = spawn(
      process.execPath,
      [path.join(__dirname, "live-drawer.js"), dir, String(started)],
      { stdio: ["ignore", "inherit", "ignore"], windowsHide: true }
    );
    drawer.on("error", () => undefined);
    drawer.unref();
    step = { dir, started, state, drawer, noteBefore: process.env[NOTE_VAR] };
    writeState(step);
    process.env[NOTE_VAR] = path.join(dir, NOTE);
  } catch {
    // Live lines that cannot be drawn never stop the command.
  }
}

/** Close the step that is open, its lines erased when this returns. */
export function liveStop(): void {
  const s = step;
  if (!s) return;
  step = null;
  if (s.noteBefore === undefined) delete process.env[NOTE_VAR];
  else process.env[NOTE_VAR] = s.noteBefore;
  try {
    // Well before the first drawing there is nothing to erase, nor to wait for.
    if (Date.now() - s.started < QUIET_MS - 100) s.drawer.kill("SIGKILL");
    else if (process.platform === "win32") {
      s.drawer.kill();
      fs.writeSync(1, s.state.label !== null ? "\r\x1b[J" : "\n\x1b[J\x1b[1A");
    } else {
      s.drawer.kill("SIGTERM");
      const gone = path.join(s.dir, GONE);
      for (let i = 0; i < 200 && !fs.existsSync(gone); i += 1) pause(5);
    }
    fs.rmSync(s.dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 20 });
  } catch {
    // The drawer ends on its own once this process does.
  }
}

/** REQ-993: this machine's times, in the git folder: they are not the project's. */
const durationsFile = (cwd: string): string | null => {
  const git = gitDirOf(cwd);
  return git ? path.join(git, "specgate", DURATIONS) : null;
};

const keyOf = (cwd: string, command: string) =>
  createHash("sha256")
    .update(`${path.resolve(cwd)}\0${command}`)
    .digest("hex")
    .slice(0, 16);

function readDurations(cwd: string): Record<string, number> {
  const file = durationsFile(cwd);
  if (!file) return {};
  try {
    const doc = JSON.parse(fs.readFileSync(file, "utf8"));
    return doc && typeof doc === "object" && !Array.isArray(doc) ? doc : {};
  } catch {
    return {};
  }
}

/** How long `command` took the last time it passed here, or null. */
export function lastDuration(cwd: string, command: string): number | null {
  const ms = readDurations(cwd)[keyOf(cwd, command)];
  return typeof ms === "number" && ms > 0 ? ms : null;
}

/** Keep how long a passing run took. */
export function keepDuration(cwd: string, command: string, ms: number): void {
  const file = durationsFile(cwd);
  if (!file) return;
  try {
    const all = readDurations(cwd);
    const key = keyOf(cwd, command);
    delete all[key]; // the newest goes last; the oldest are dropped
    const entries = [...Object.entries(all), [key, Math.round(ms)] as const].slice(-KEPT);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // A time that cannot be kept is asked for again next run.
  }
}

/**
 * The open step now runs `command`, its output going to `logs`. `hold`: the
 * commands that start beside it do not take its place.
 */
export function liveCommand(cwd: string, command: string, logs: string[], hold = false): void {
  if (!step || step.held) return;
  step.held = hold;
  step.state = { ...step.state, since: Date.now(), last: lastDuration(cwd, command), logs };
  try {
    writeState(step);
  } catch {
    // Drawn as it was.
  }
}

export interface LiveCommand {
  /** The step's name when none is open. */
  label: string;
  /** What names the command between runs, when its text changes from one to the next. */
  key?: string;
  /** What it says on stderr goes with its stdout, in the order it said it. */
  merged?: boolean;
}

/**
 * `spawnSync`, as a step: on a terminal its output goes to files the drawer
 * reads, and comes back as `spawnSync` gives it. `args` null: a shell line.
 */
export function liveSpawn(
  command: string,
  args: readonly string[] | null,
  options: SpawnSyncOptionsWithStringEncoding,
  as: LiveCommand
): SpawnSyncReturns<string> {
  // A command that says a lot is not a command that failed: the same limit with and without lines.
  const run = (asked: SpawnSyncOptionsWithStringEncoding) => {
    const o = { maxBuffer: 64 * 1024 * 1024, ...asked };
    return args === null ? spawnSync(command, { ...o, shell: true }) : spawnSync(command, args, o);
  };
  if (!liveOn()) return run(options);

  const opened = step === null;
  if (opened) liveStep(as.label);
  const cwd = String(options.cwd || process.cwd());
  const key = as.key || [command, ...(args || [])].join(" ");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-run-"));
  const files = [path.join(dir, "stdout"), path.join(dir, "stderr")];
  const fds = files.map((f) => fs.openSync(f, "w"));
  try {
    // Another specgate says which file it is on; its output is a document, not its progress.
    const own = path.basename(args?.[0] ?? "") === "specgate.js";
    liveCommand(cwd, key, own ? [] : files);
    const started = Date.now();
    const stdin = Array.isArray(options.stdio) ? options.stdio[0] : "pipe";
    const r = run({ ...options, stdio: [stdin, fds[0], fds[as.merged ? 0 : 1]] });
    if (r.status === 0) keepDuration(cwd, key, Date.now() - started);
    const [stdout, stderr] = files.map((f) => fs.readFileSync(f, "utf8"));
    return { ...r, stdout, stderr, output: [null, stdout, stderr] };
  } finally {
    for (const fd of fds) fs.closeSync(fd);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 20 });
    if (opened) liveStop();
  }
}

underTask.open = () => liveStep(null);
underTask.close = liveStop;

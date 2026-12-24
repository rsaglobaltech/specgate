/**
 * live-progress REQ-992: the process that draws the live lines.
 *
 * It is a process of its own because the command's is blocked in `spawnSync`
 * while its tests run. It reads what to draw from the folder it is given, and
 * leaves the cursor at the start of the row it found it on, so whoever writes
 * next writes where it would have without it. Told to end (SIGTERM), stopped
 * with the command (Ctrl-C) or left alone, it erases its lines first.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { lastLine, plainLine, timeLine } from "./live-text";

/** What the command writes for its drawer, in `state.json`. */
export interface LiveState {
  /** When the step, or the command it is running, started. */
  since: number;
  /** How long that command's last passing run took. */
  last: number | null;
  /** The files its output goes to. */
  logs: string[];
  /** Drawn on a row of its own; null when the command drew it already. */
  label: string | null;
  ascii: boolean;
}

/** Nothing is drawn before this. */
export const QUIET_MS = 1000;
export const STATE = "state.json";
/** The file of the project the step is on. */
export const NOTE = "note";
/** Written once the lines are erased. */
export const GONE = "gone";

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;

function tailOf(file: string): { text: string; at: number } {
  let fd: number | null = null;
  try {
    fd = fs.openSync(file, "r");
    const { size, mtimeMs } = fs.fstatSync(fd);
    const buffer = Buffer.alloc(Math.min(size, 8192));
    fs.readSync(fd, buffer, 0, buffer.length, size - buffer.length);
    return { text: buffer.toString("utf8"), at: mtimeMs };
  } catch {
    return { text: "", at: 0 };
  } finally {
    if (fd !== null) fs.closeSync(fd);
  }
}

function main(dir: string, started: number): void {
  const parent = process.ppid;
  let own = false;
  let drawn = "";

  const erase = () => {
    if (drawn) fs.writeSync(1, own ? "\r\x1b[J" : "\n\x1b[J\x1b[1A");
    drawn = "";
  };
  const leave = () => {
    try {
      erase();
      fs.writeFileSync(path.join(dir, GONE), "");
    } catch {
      // The terminal or the folder is gone: nothing left to erase.
    }
    process.exit(0);
  };
  for (const s of ["SIGTERM", "SIGINT", "SIGHUP"] as const) process.on(s, leave);

  const tick = () => {
    if (process.ppid !== parent) leave();
    if (Date.now() - started < QUIET_MS) return;
    let state: LiveState;
    try {
      state = JSON.parse(fs.readFileSync(path.join(dir, STATE), "utf8"));
    } catch {
      return; // being written, or the command is ending
    }
    const width = Math.max(20, (process.stdout.columns || 80) - 6);
    const rows: string[] = [];
    if (state.label !== null) {
      rows.push(`  ${state.ascii ? "*" : "◌"}  ${plainLine(state.label, width)}`);
    }
    const time = timeLine(Date.now() - state.since, state.last, state.ascii);
    rows.push(`     ${dim(plainLine(time, width))}`);
    const newest = state.logs.map(tailOf).sort((a, b) => b.at - a.at);
    const on =
      newest.map((l) => lastLine(l.text, width)).find(Boolean) ||
      (state.logs.length ? "" : lastLine(tailOf(path.join(dir, NOTE)).text, width));
    if (on) rows.push(`     ${dim(on)}`);

    const text = rows.join("\n");
    if (text === drawn) return;
    own = state.label !== null;
    const up = rows.length - (own ? 1 : 0);
    // Raw mode would need `\r\n`; the terminal's own does the carriage return.
    fs.writeSync(1, `${own ? "\r\x1b[J" : "\n\x1b[J"}${text}${up ? `\x1b[${up}A` : ""}\r`);
    drawn = text;
  };
  setInterval(tick, 200);
}

if (require.main === module) main(process.argv[2], Number(process.argv[3]));

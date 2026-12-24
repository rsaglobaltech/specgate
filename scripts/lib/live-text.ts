/**
 * live-progress REQ-992…994: what the live lines say, apart from how they get
 * on the screen — the time run, the bar against the last run, and the last
 * line the step's command printed.
 */

/** A length of time as a person says it: `45s`, `3m`, `1h 05m`. */
export function about(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 90) return `${s}s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

/** The time run, to the second: it is what shows that the step moves. */
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

const BAR = 20;

/** REQ-993: the time run and, with a past run to compare with, the bar and the time left. */
export function timeLine(ran: number, last: number | null, ascii: boolean): string {
  if (!last) return clock(ran);
  if (ran > last) return `${clock(ran)} · longer than last time (${about(last)})`;
  const full = Math.min(BAR, Math.floor((ran / last) * BAR));
  const bar = (ascii ? "#" : "█").repeat(full) + (ascii ? "-" : "░").repeat(BAR - full);
  return `${bar}  ${clock(ran)} · ~${about(last - ran)} left`;
}

/* eslint-disable no-control-regex */
const SEQUENCES =
  /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[[0-?]*[ -/]*[@-~]|\x1b[ -/]*[0-~]|[\x00-\x1f\x7f-\x9f]/g;
/* eslint-enable no-control-regex */
const WIDE =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Extended_Pictographic}/u;

/** One line safe to draw: no control characters, and no wider than `width`. */
export function plainLine(text: string, width: number): string {
  let used = 0;
  let out = "";
  for (const ch of text.replace(/\t/g, " ").replace(SEQUENCES, "").trim()) {
    used += WIDE.test(ch) ? 2 : 1;
    if (used > width) break;
    out += ch;
  }
  return out;
}

/** REQ-994: the last line with something in it; a `\r` redraws a line, so it ends one too. */
export function lastLine(text: string, width: number): string {
  const lines = text.split(/[\r\n]+/);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = plainLine(lines[i], width);
    if (line) return line;
  }
  return "";
}

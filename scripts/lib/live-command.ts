/**
 * live-progress REQ-992, REQ-994: loaded before a command's own script, when a
 * person is at the terminal or another specgate shows this one's work.
 *
 * It opens the command itself as a step, until the command prints or runs
 * something, and tells the drawer which of the project's files it is reading:
 * here, once, and not in each of the places that read one.
 */
import fs from "node:fs"; // the module itself: its own `readFileSync` is the one replaced
import * as path from "node:path";
import { NOTE_VAR, liveOn, liveStep } from "./live";

/** They wait for a program or a person, not for work to end. */
const WAITING = new Set(["mcp", "lsp", "studio", "watch", "events", "tour", "guard"]);
const EVERY_MS = 150;

function noteReads(): void {
  const root = process.cwd() + path.sep;
  const read = fs.readFileSync;
  let next = 0;
  (fs as { readFileSync: unknown }).readFileSync = function (this: unknown, ...a: unknown[]) {
    const note = process.env[NOTE_VAR];
    if (note && typeof a[0] === "string" && Date.now() >= next) {
      const full = path.resolve(a[0]);
      const rel = full.startsWith(root) ? full.slice(root.length) : "";
      if (rel && !/(^|[\\/])(node_modules|\.git)[\\/]/.test(rel)) {
        next = Date.now() + EVERY_MS;
        try {
          fs.writeFileSync(note, rel);
        } catch {
          // The step it was for has ended.
        }
      }
    }
    return (read as (...x: unknown[]) => unknown).apply(this, a);
  };
}

const words = (process.env.SPECGATE_LIVE_COMMAND || "").split(" ").filter(Boolean);
delete process.env.SPECGATE_LIVE_COMMAND;
if (words.length && !words.some((w) => WAITING.has(w))) {
  try {
    if (liveOn()) liveStep(`specgate ${words.join(" ")}`);
    if (process.env[NOTE_VAR]) noteReads();
  } catch {
    // The command matters more than what is drawn about it.
  }
}

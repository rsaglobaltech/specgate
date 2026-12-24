/**
 * What changed in the person's working copy while an agent worked (REQ-1003).
 *
 * A worktree keeps an agent apart only while it stays there: with no sandbox it
 * can write anywhere the person can. Nobody can tell who wrote a file, so what
 * changed is said and decides nothing.
 */

import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { QUESTION_COMMIT } from "../../lib/agent-watch";
import { git } from "./shared";

/** Above it a file is compared by size and time: reading it would hold the run. */
const READ_LIMIT = 5 * 1024 * 1024;

/** The harness's own: its state, and the questions it writes for the agents (REQ-494). */
const OWN = /^(.*\/)?(\.harness\/|\.specgate\/|docs\/specs\/changes\/[^/]+\/questions\.md$)/;

function stateOf(file: string): string {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return "absent";
  if (stat.isSymbolicLink()) return `link ${fs.readlinkSync(file)}`;
  // Another repository inside this one: git shows its folder.
  if (!stat.isFile()) return "folder";
  if (stat.size > READ_LIMIT) return `${stat.size} ${stat.mtimeMs}`;
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

interface CopyState {
  head: string;
  /** Each file that differs from the commit, with what it holds. */
  dirty: Map<string, string>;
}

function read(root: string): CopyState | null {
  const status = git(root, ["status", "--porcelain", "-z", "-uall", "--no-renames"]);
  if (status.status !== 0) return null;
  const dirty = new Map<string, string>();
  for (const entry of status.stdout.split("\0")) {
    const file = entry.slice(3);
    if (file && !OWN.test(file)) dirty.set(file, stateOf(path.join(root, file)));
  }
  return { head: (git(root, ["rev-parse", "HEAD"]).stdout || "").trim(), dirty };
}

/** Take note of the working copy; the function returned names what changed since. */
export function watchWorkingCopy(projectDir: string): () => string[] {
  const root = (git(projectDir, ["rev-parse", "--show-toplevel"]).stdout || "").trim();
  const before = root ? read(root) : null;
  return () => {
    const after = before && read(root);
    if (!after) return [];
    const changed = new Set<string>();
    for (const [file, state] of after.dirty)
      if (before.dirty.get(file) !== state) changed.add(file);
    // Clean now: committed as it was, or put back over what the person had.
    for (const [file, state] of before.dirty)
      if (!after.dirty.has(file) && stateOf(path.join(root, file)) !== state) changed.add(file);
    if (before.head && before.head !== after.head) {
      // The questions the harness commits for its agents (REQ-494) are its own.
      const asked = new Set(
        // prettier-ignore
        (git(root, ["log", "--format=", "--name-only", "-z", "-F", `--grep=${QUESTION_COMMIT}`, `${before.head}..${after.head}`]).stdout || "").split("\0")
      );
      const moved = git(root, ["diff", "--name-only", "-z", before.head, after.head]).stdout || "";
      for (const file of moved.split("\0")) {
        if (!file || OWN.test(file) || asked.has(file)) continue;
        if (before.dirty.get(file) !== stateOf(path.join(root, file))) changed.add(file);
      }
    }
    return [...changed].sort();
  };
}

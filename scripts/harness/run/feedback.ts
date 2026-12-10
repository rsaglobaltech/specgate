/**
 * feedback-files REQ-863, REQ-864 (#586): what the gate and the reviewer said,
 * and the change a reviewer judges, written whole to files in the worktree the
 * agent works in, instead of cut to fit its prompt.
 *
 * The directory ignores itself (a `.gitignore` holding `*`), so every git
 * command the harness runs — `status --porcelain`, `ls-files
 * --exclude-standard`, `add -A`, `clean -fd` — leaves it alone: the lane and
 * write-scope checks never count it, no commit carries it, and discarding a
 * reviewer's edits does not delete it.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { feedbackFitsInline } from "../../../packages/core/src/domain/AgentPrompt";

/** Where the files go, relative to the worktree. */
export const FEEDBACK_DIR = ".specops/harness-feedback";

/** What each file holds, by its suffix. */
export type FeedbackKind = "gate" | "review" | "review.diff";

/** `<FEEDBACK_DIR>/<REQ>-<kind>`, relative to the worktree, as a prompt names it. */
export function feedbackPath(requirement: string, kind: FeedbackKind): string {
  const name = kind === "review.diff" ? `${requirement}-review.diff` : `${requirement}-${kind}.txt`;
  return `${FEEDBACK_DIR}/${name}`;
}

/**
 * Write `text` whole to its file. Returns the path relative to the worktree, or
 * `undefined` when it could not be written: the caller then falls back to what
 * the prompt did before, never to less.
 */
export function writeFeedback(
  worktreeDir: string,
  requirement: string,
  kind: FeedbackKind,
  text: string
): string | undefined {
  const rel = feedbackPath(requirement, kind);
  try {
    const dir = path.join(worktreeDir, ...FEEDBACK_DIR.split("/"));
    fs.mkdirSync(dir, { recursive: true });
    const ignore = path.join(dir, ".gitignore");
    if (!fs.existsSync(ignore)) {
      fs.writeFileSync(ignore, "# Written by the specgate harness: never committed.\n*\n");
    }
    fs.writeFileSync(path.join(worktreeDir, ...rel.split("/")), text, "utf8");
    return rel;
  } catch {
    return undefined;
  }
}

/**
 * REQ-863: a text for the next prompt. Short enough to show whole, it stays in
 * the prompt and no file is written (`undefined`); longer, it is written whole
 * and its path returned.
 */
export function handOver(
  worktreeDir: string,
  requirement: string,
  kind: "gate" | "review",
  text: string
): string | undefined {
  if (!text || feedbackFitsInline(text)) return undefined;
  return writeFeedback(worktreeDir, requirement, kind, String(text).trim() + "\n");
}

/** The whole text the prompt archived at `rel` points to, if the worktree still holds it. */
export function readFeedback(worktreeDir: string, rel: string): string | undefined {
  if (!rel.startsWith(`${FEEDBACK_DIR}/`)) return undefined;
  try {
    return fs.readFileSync(path.join(worktreeDir, ...rel.split("/")), "utf8").trim();
  } catch {
    return undefined;
  }
}

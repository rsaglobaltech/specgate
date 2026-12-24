import * as fs from "node:fs";
import { applyLearnedRule, applyPromotion } from "./trust";
import * as path from "node:path";
import { namedBy, questionTable } from "../../packages/core/src/domain/Clarification";
import { draftReport } from "../cli/commands/spec/DraftCommand";
import { isUntouchedLayer, type LayerId } from "../../packages/core/src/domain/ChangeLayers";
import {
  OPEN_POINTS_FIX,
  openPointsOf,
  openPointsWritten,
  type OpenPoints,
} from "../../packages/core/src/domain/OpenPoints";
import { listChangeIds } from "../../packages/core/src/infrastructure/ChangeWorkspace";
import { approveLayers, changeApprovals, isApproved } from "./approvals";
import { type Diagnostic, warning } from "./diagnostics";
import { unwrittenChanges } from "./in-flight";
import type { Identity } from "../../packages/core/src/domain/Approvals";
import { contractCitationWarnings } from "./story-part";
import { STORY_LINK } from "./workspace";
import {
  parseReviewNotes,
  withNoteAdded,
  withNotesAddressed,
  type ReviewChange,
  type ReviewNote,
} from "../../packages/core/src/domain/ReviewNotes";

export type { ReviewChange, ReviewNote };

/**
 * A person's review of a draft change (REQ-206, REQ-207): approving it, which
 * Build waits for, and asking for a change in their own words.
 */

const CHANGES = path.join("docs", "specs", "changes");

function changeDir(projectDir: string, id: string): string {
  return path.join(projectDir, CHANGES, id);
}

function read(file: string): string | undefined {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
}

/**
 * When the change was approved, or "" while it is not. A 1.0 change, and any
 * change with recorded approvals, is approved only while every written layer's
 * approvals match its text (REQ-314); a 0.27 change without any reads the
 * `approved:` line it always had.
 */
export function approvedOn(projectDir: string, id: string): string {
  const yaml = read(path.join(changeDir(projectDir, id), "change.yaml")) || "";
  const line = (/^approved:\s*(\S+)/m.exec(yaml) || [])[1] || "";
  const state = changeApprovals(projectDir, id);
  if (state.schema === "layered" || state.recorded) return state.approved ? state.approvedAt : "";
  return line;
}

/** What clears a blocker: answer a question, confirm the spec says its answer, or open a requirement (REQ-206). */
export interface BlockerAction {
  kind: "answer" | "confirm" | "open";
  question?: string;
  requirement?: string;
}

export interface Blocker {
  code: string;
  message: string;
  /** What to do about it, as the rule that found it says, and where. */
  fix?: string;
  target?: string;
  action?: BlockerAction;
}

/** Does a message name this question — `Q1`, and not `Q10`? */
const names = (message: string, id: string) => namedBy(id).test(message);

/** The open points of a layered change's discover.md; null when it has no such file. */
export function changeOpenPoints(projectDir: string, id: string): OpenPoints | null {
  const discover = read(path.join(changeDir(projectDir, id), "discover.md"));
  if (discover === undefined) return null;
  // Nobody wrote the story: nothing says what is open, as with no section.
  return openPointsOf(isUntouchedLayer("discover", discover, id) ? "" : discover);
}

/**
 * REQ-1005: said and not refused — a change opened before the section, or a
 * story nobody wrote. A draft says what is open in its questions.md, and a part
 * of a workspace story in the story's.
 */
export function openPointsMissing(projectDir: string, id: string): Diagnostic[] {
  const points = changeOpenPoints(projectDir, id);
  if (!points || points.present) return [];
  const elsewhere = ["questions.md", STORY_LINK];
  if (elsewhere.some((f) => fs.existsSync(path.join(changeDir(projectDir, id), f)))) return [];
  return [
    warning(
      "open_points_unwritten",
      `discover.md of ${id} does not say what the request leaves open.`,
      { target: id, fix: OPEN_POINTS_FIX }
    ),
  ];
}

/** What stops a change from being approved: checklist errors and open questions, each with its action. */
/** `skip_specs: true` in the change's change.yaml. */
function skipsSpecs(projectDir: string, id: string): boolean {
  const yaml = read(path.join(changeDir(projectDir, id), "change.yaml")) || "";
  return /^skip_specs:\s*true\s*$/m.test(yaml);
}

/** approve-around-questions REQ-771: the change's requirements marked Needs Clarification, quoted or not. */
function waitingRequirements(projectDir: string, id: string): Set<string> {
  const out = new Set<string>();
  const specs = path.join(changeDir(projectDir, id), "specs");
  let caps: string[] = [];
  try {
    caps = fs.readdirSync(specs);
  } catch {
    return out;
  }
  for (const cap of caps) {
    const text = read(path.join(specs, cap, "spec.md")) || "";
    for (const block of text.split(/^(?=#{3,4} Requirement: )/m)) {
      const req = /^#{3,4} Requirement: (REQ-\d+)/.exec(block)?.[1];
      if (req && /specgate:trace[^>]*\bstatus="?Needs Clarification"?/.test(block)) out.add(req);
    }
  }
  return out;
}

export function approvalBlockers(projectDir: string, id: string): Blocker[] {
  const out: Blocker[] = [];
  const questionsMd = read(path.join(changeDir(projectDir, id), "questions.md"));
  const questions = questionsMd ? questionTable(questionsMd) : [];
  const actionFor = (message: string): BlockerAction | undefined => {
    // An answered question still holding something — D7, or D13's assumption to review — is confirmed.
    const q = questions.find((x) => names(message, x.id));
    if (q)
      return q.answered ? { kind: "confirm", question: q.id } : { kind: "answer", question: q.id };
    // `REQ-001.` ends a sentence: the id is REQ-001.
    const req = (/REQ-[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*/.exec(message) || [])[0];
    return req ? { kind: "open", requirement: req } : undefined;
  };
  // approve-around-questions REQ-771: a requirement that waits for an answer
  // (Needs Clarification) is refused by `apply` on its own; what concerns only
  // such requirements does not hold back approving the rest of the change.
  const waiting = waitingRequirements(projectDir, id);
  const onlyWaiting = (ids: string[]) => ids.length > 0 && ids.every((r) => waiting.has(r));
  const reqsIn = (message: string) => [...new Set(message.match(/REQ-\d+/g) || [])];
  const questionWaits = (q: { blocks: string[] }) =>
    onlyWaiting(q.blocks.flatMap((b) => b.match(/REQ-\d+/g) || []));
  const concernsOnlyWaiting = (message: string) => {
    // An answered question is the next step, not a wait: it still asks to be confirmed and written out.
    const q = questions.find((x) => names(message, x.id));
    if (q) return !q.answered && questionWaits(q);
    return onlyWaiting(reqsIn(message));
  };
  const r = draftReport(projectDir, id);
  // A change that alters no behaviour (`skip_specs`), as the use cases of REQ-636: no delta to check.
  const noSpecs =
    "failure" in r && r.failure.code === "draft_no_specs" && skipsSpecs(projectDir, id);
  if ("failure" in r) {
    if (!noSpecs) out.push({ code: r.failure.code, message: r.failure.message });
  } else {
    for (const d of r.report.status) {
      if (d.severity !== "error") continue;
      if (concernsOnlyWaiting(d.message)) continue;
      out.push({
        code: d.code,
        message: d.message,
        action: actionFor(d.message),
        ...(d.fix ? { fix: d.fix } : {}),
        ...(d.target ? { target: d.target } : {}),
      });
    }
  }
  // REQ-415: a part of a story cites the contracts' operations as they are.
  for (const d of contractCitationWarnings(projectDir, id)) {
    if (d.severity !== "error") continue;
    out.push({
      code: d.code,
      message: d.message,
      action: actionFor(d.message),
      ...(d.fix ? { fix: d.fix } : {}),
      ...(d.target ? { target: d.target } : {}),
    });
  }
  // REQ-1005, REQ-1006: the section is there to be written, and a question to be answered.
  const points = changeOpenPoints(projectDir, id);
  if (points?.present) {
    if (!openPointsWritten(points)) {
      out.push({
        code: "open_points_unwritten",
        message: `discover.md of ${id} has its open points empty.`,
        fix: OPEN_POINTS_FIX,
      });
    }
    for (const q of points.questions) {
      if (q.answer) continue;
      out.push({
        code: "approve_question_open",
        message: `discover.md asks: ${q.text}`,
        fix: "Write the person's answer after it: `- Q: <question> → <answer>`.",
      });
    }
  }
  for (const q of questions) {
    if (!q.answered && !questionWaits(q) && !out.some((b) => names(b.message, q.id))) {
      out.push({
        code: "approve_question_open",
        message: `${q.id} is open: ${q.text}`,
        action: { kind: "answer", question: q.id },
        fix: `Answer ${q.id} in questions.md.`,
      });
    }
  }
  return out;
}

/**
 * old-tests-stand REQ-1004: the written changes a person could not approve as
 * they are. An agent that ran only `check` asked for the approval, was refused,
 * and wrote the code without it.
 */
export function notApprovableNotes(projectDir: string): Diagnostic[] {
  const unwritten = new Set(unwrittenChanges(projectDir));
  return listChangeIds(projectDir)
    .filter((id) => !unwritten.has(id) && !isApproved(projectDir, id))
    .flatMap((id) => {
      const [first, ...more] = approvalBlockers(projectDir, id);
      if (!first) return [];
      const rest = more.length > 0 ? ` (and ${more.length} more)` : "";
      return [
        warning(
          "change_not_approvable",
          `Change ${id} cannot be approved yet: ${first.message}${rest}`,
          { target: id, fix: `specgate change validate ${id}` }
        ),
      ];
    });
}

export type ApproveOutcome =
  | {
      ok: true;
      change: string;
      approved: string;
      layers?: LayerId[];
      pending?: LayerId[];
      scenarioIds?: string[];
    }
  | { ok: false; code: string; message: string; blockers?: Blocker[]; fix?: string };

/**
 * Record that a person approved the change (REQ-206): the layers they own, or
 * the one named (REQ-311). `approved` is the date once every layer is in, ""
 * while some still wait.
 */
export function approveChange(
  projectDir: string,
  id: string,
  today: string,
  layer?: LayerId,
  /** REQ-562: who approves — the proxy's user in a team's studio; git's identity otherwise. */
  who?: Identity
): ApproveOutcome {
  if (!fs.existsSync(changeDir(projectDir, id))) {
    return { ok: false, code: "change_not_found", message: `No open change ${id}.` };
  }
  const blockers = approvalBlockers(projectDir, id);
  if (blockers.length) {
    return {
      ok: false,
      code: "approve_blocked",
      message: `${id} cannot be approved yet: ${blockers.map((b) => b.message).join("; ")}`,
      blockers,
      // REQ-416: each blocker's own fix, not a generic one (truck-flote, MS8-1).
      fix: blockers
        .filter((b) => b.fix)
        .map((b) => (b.target ? `${b.target}: ${b.fix}` : b.fix))
        .join(" "),
    };
  }
  const out = approveLayers(projectDir, id, layer ? [layer] : null, today, who);
  // REQ-672: a promotion change raises its module's trust level once it is approved.
  if (out.ok && out.approved) {
    applyPromotion(projectDir, id);
    // REQ-685: a learned rule becomes a principle once it is approved.
    applyLearnedRule(projectDir, id);
  }
  return out;
}

export interface ReviewNoteRow {
  date: string;
  requirement: string;
  text: string;
}

/** review.md of a change, relative to the project with `/`. */
export const reviewFile = (id: string) => `${CHANGES.split(path.sep).join("/")}/${id}/review.md`;

/** Every note of the change's review.md, each open or addressed, with what changed (REQ-484). */
export function reviewNoteList(projectDir: string, id: string): ReviewNote[] {
  return parseReviewNotes(read(path.join(changeDir(projectDir, id), "review.md")) || "");
}

/** The change's review notes, as the old studio's Review lists them (REQ-207). */
export function reviewNotes(projectDir: string, id: string): ReviewNoteRow[] {
  return reviewNoteList(projectDir, id).map((n) => ({
    date: n.date,
    requirement: n.requirement || "",
    text: n.text,
  }));
}

/** What `change show --json` gives under `review` (REQ-484). */
export function reviewOf(
  projectDir: string,
  id: string
): { file: string | null; open: number; notes: ReviewNote[] } {
  const exists = fs.existsSync(path.join(changeDir(projectDir, id), "review.md"));
  const notes = reviewNoteList(projectDir, id);
  return {
    file: exists ? reviewFile(id) : null,
    open: notes.filter((n) => n.state === "open").length,
    notes,
  };
}

/** Ask the draft for a change in your own words (REQ-207). */
export function noteChange(
  projectDir: string,
  id: string,
  text: string,
  requirement: string,
  today: string
): { ok: true; change: string; notes: number } | { ok: false; code: string; message: string } {
  if (!fs.existsSync(changeDir(projectDir, id))) {
    return { ok: false, code: "change_not_found", message: `No open change ${id}.` };
  }
  if (!text.trim()) return { ok: false, code: "note_empty", message: "The request is empty." };
  const file = path.join(changeDir(projectDir, id), "review.md");
  fs.writeFileSync(file, withNoteAdded(read(file), id, { date: today, requirement, text }), "utf8");
  return { ok: true, change: id, notes: reviewNoteList(projectDir, id).length };
}

/** Mark notes addressed, each with what changed (REQ-485). */
export function addressNotes(
  projectDir: string,
  id: string,
  addressed: Array<{ id: string; changes: ReviewChange[] }>,
  today: string
): void {
  if (addressed.length === 0) return;
  const file = path.join(changeDir(projectDir, id), "review.md");
  fs.writeFileSync(file, withNotesAddressed(read(file) || "", addressed, today), "utf8");
}

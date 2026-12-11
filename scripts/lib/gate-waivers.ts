/**
 * Waivers: a finding the team accepts, by name, with a reason, an owner and a
 * date it expires (REQ-891, issue #546).
 *
 *   waivers:
 *     - rule: tdd               # or code: strict_tdd_1
 *       requirement: REQ-003    # or file: src/legacy/** (both: both must match)
 *       reason: legacy import, tests come with the rewrite
 *       owner: ana
 *       expires: 2027-01-31     # the last day it holds
 *
 * Waived findings are reported as `gate_finding_waived` and do not fail the
 * gate; from the day after `expires`, the waiver itself fails it.
 */

import { warning, type Diagnostic } from "../../packages/core/src/domain/Diagnostic";

/** The rules of `validate --strict` a waiver can name: check's own stages are not waivable yet. */
export const WAIVABLE_RULES = [
  "tdd",
  "scenarios",
  "requirements",
  "links",
  "coverage",
  "use_cases",
  "state_machines",
] as const;

export interface Waiver {
  readonly rule?: string;
  readonly code?: string;
  readonly requirement?: string;
  readonly file?: string;
  readonly reason: string;
  readonly owner: string;
  readonly expires: string;
}

const KEYS = ["rule", "code", "requirement", "file", "reason", "owner", "expires"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The waivers `waivers:` lists; what cannot be read goes to `problems`, each with its fix. */
export function parseWaivers(
  raw: unknown,
  problems: Array<{ message: string; fix: string }>
): Waiver[] {
  if (raw === undefined || raw === null || raw === "") return [];
  if (!Array.isArray(raw)) {
    problems.push({
      message: "`waivers:` is not a list",
      fix: "Write each waiver as `- rule: tdd` with requirement, reason, owner and expires under it.",
    });
    return [];
  }
  const out: Waiver[] = [];
  raw.forEach((item, i) => {
    const at = `waivers[${i + 1}]`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      problems.push({
        message: `${at} is not a mapping`,
        fix: "Write it as `- rule: tdd` with requirement, reason, owner and expires indented under it.",
      });
      return;
    }
    const w = item as Record<string, unknown>;
    const s = (k: string) => (w[k] === undefined || w[k] === null ? "" : String(w[k]).trim());
    let ok = true;
    const problem = (message: string, fix: string) => {
      ok = false;
      problems.push({ message: `${at}: ${message}`, fix });
    };
    for (const k of Object.keys(w)) {
      if (!KEYS.includes(k))
        problem(`\`${k}\` is not a key of a waiver`, `The keys are ${KEYS.join(", ")}.`);
    }
    if (!s("rule") && !s("code")) {
      problem(
        "names neither a rule nor a code",
        "Name the rule (e.g. `rule: tdd`) or the finding's code (e.g. `code: strict_tdd_1`)."
      );
    }
    if (s("rule") && !(WAIVABLE_RULES as readonly string[]).includes(s("rule"))) {
      problem(
        `rule \`${s("rule")}\` cannot be waived`,
        `A waiver names one of ${WAIVABLE_RULES.join(", ")}; check's own stages are set by their level in rules:.`
      );
    }
    if (!s("requirement") && !s("file")) {
      problem(
        "names neither a requirement nor a file",
        "Name what it waives: `requirement: REQ-NNN` or `file: <path or glob>`."
      );
    }
    for (const k of ["reason", "owner"]) {
      if (!s(k))
        problem(`has no \`${k}\``, `Write \`${k}:\` — a waiver says why, and who answers for it.`);
    }
    if (!s("expires")) {
      problem("has no `expires`", "Write `expires: YYYY-MM-DD`, the last day it holds.");
    } else if (!DATE.test(s("expires")) || Number.isNaN(Date.parse(`${s("expires")}T00:00:00Z`))) {
      problem(
        `expires \`${s("expires")}\` is not a date`,
        "Write it as YYYY-MM-DD, e.g. expires: 2027-01-31."
      );
    }
    if (!ok) return;
    out.push({
      ...(s("rule") ? { rule: s("rule") } : {}),
      ...(s("code") ? { code: s("code") } : {}),
      ...(s("requirement") ? { requirement: s("requirement") } : {}),
      ...(s("file") ? { file: s("file") } : {}),
      reason: s("reason"),
      owner: s("owner"),
      expires: s("expires"),
    });
  });
  return out;
}

/** A glob over a path: `*` within a segment, `**` across them. */
function globMatches(glob: string, file: string): boolean {
  const norm = (p: string) => p.replace(/\\/g, "/").replace(/^\.\//, "");
  const source = norm(glob)
    .split("**")
    .map((part) =>
      part
        .split("*")
        .map((lit) => lit.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join("[^/]*")
    )
    .join(".*");
  return new RegExp(`^${source}$`).test(norm(file));
}

/** The first waiver that matches a finding of a rule, if any. */
export function waiverFor(
  waivers: readonly Waiver[],
  rule: string,
  finding: Diagnostic
): Waiver | undefined {
  return waivers.find((w) => {
    if (!(w.rule === rule || (w.code && w.code === finding.code))) return false;
    if (w.rule && w.code && !(w.rule === rule && w.code === finding.code)) return false;
    if (w.requirement) {
      const id = w.requirement;
      const word = new RegExp(`(^|[^\\w-])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w])`);
      if (finding.target !== id && !word.test(finding.message)) return false;
    }
    if (w.file && !(finding.file && globMatches(w.file, finding.file))) return false;
    return true;
  });
}

/** The waivers past their date: `expires` is the last day one holds. */
export function expiredWaivers(waivers: readonly Waiver[], on: string): Waiver[] {
  return waivers.filter((w) => on > w.expires);
}

/** What a waiver waives, in a few words: `tdd for REQ-003`. */
export function describeWaiver(w: Waiver): string {
  const what = [w.rule, w.code].filter(Boolean).join(" ");
  const where = [w.requirement, w.file].filter(Boolean).join(" in ");
  return `${what} for ${where}`;
}

/** A finding a waiver matches, as it is reported: a warning that carries the waiver. */
export function waivedFinding(finding: Diagnostic, w: Waiver): Diagnostic {
  return warning(
    "gate_finding_waived",
    `${finding.code}${finding.target ? ` on ${finding.target}` : ""} waived until ${w.expires} by ${w.owner}: ${w.reason} — ${finding.message}`,
    {
      ...(finding.target ? { target: finding.target } : {}),
      ...(finding.file ? { file: finding.file } : {}),
      ...(finding.line ? { line: finding.line } : {}),
      fix: `Fix it before ${w.expires}, then remove the waiver from .specgate/gate.yaml.`,
    }
  );
}

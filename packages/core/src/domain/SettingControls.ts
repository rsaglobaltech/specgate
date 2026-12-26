/**
 * reviewed-controls REQ-984: the settings that say what is checked and how
 * strictly, and the findings accepted as debt, compared between two moments.
 */
import type { ControlChange } from "./ControlRecord";
import type { GateBaseline } from "./GateBaseline";
import { fingerprint } from "./GateBaseline";
import type { HarnessSettings } from "./HarnessConfig";
import type { QualityCheck, QualityConfig } from "./QualityChecks";
import type { Baseline } from "./Sarif";
import { alwaysSucceeds } from "./TestRunControls";

const FILE = "harness.config.yaml";
type Settings = Partial<HarnessSettings>;

const COMMANDS: Array<[key: string, of: (s: Settings) => string | undefined]> = [
  ["test_cmd", (s) => s.testCmd],
  ["test_cmd_affected", (s) => s.testCmdAffected],
  ["bdd_cmd", (s) => s.bddCmd],
  ["arch_cmd", (s) => s.archCmd],
  ["arch_sarif", (s) => s.archSarif],
];
const RANK: Record<QualityConfig["level"], number> = { strict: 2, basic: 1, custom: 0, "": 0 };
const NONE: QualityConfig = {
  level: "",
  diffCoverage: null,
  mutationScore: null,
  checks: [],
  commitTypes: [],
};

const shown = (v: unknown) => (v === "" || v === null || v === undefined ? "nothing" : `\`${v}\``);

export function settingChanges(before: Settings, after: Settings): ControlChange[] {
  const out: ControlChange[] = [];
  const say = (what: string, weakens: boolean) => out.push({ what, file: FILE, weakens });

  for (const [key, of] of COMMANDS) {
    const [x, y] = [(of(before) || "").trim(), (of(after) || "").trim()];
    if (x === y) continue;
    // A command that runs nothing is a command removed. The affected tests' one only saves time.
    const removed = x !== "" && (y === "" || (alwaysSucceeds(y) && !alwaysSucceeds(x)));
    say(
      `${key} changed from ${shown(x)} to ${shown(y)}`,
      removed && !(key === "test_cmd_affected" && y === "") && key !== "arch_sarif"
    );
  }

  const [q, r] = [before.quality || NONE, after.quality || NONE];
  if (q.level !== r.level)
    say(
      `the quality level changed from ${shown(q.level)} to ${shown(r.level)}`,
      RANK[r.level] < RANK[q.level]
    );
  for (const [key, check, x, y] of [
    ["diff_coverage", "coverage", q.diffCoverage, r.diffCoverage],
    ["mutation_score", "mutation", q.mutationScore, r.mutationScore],
  ] as const) {
    if (x === y) continue;
    say(
      `${key}, the score of the ${check} check, changed from ${shown(x)} to ${shown(y)}`,
      (y ?? -1) < (x ?? -1)
    );
  }

  const now = new Map(r.checks.map((c) => [c.name, c]));
  for (const c of q.checks) {
    const d = now.get(c.name);
    if (!d) say(`the check ${c.name} was removed`, true);
    else checkChange(c, d, say);
  }
  const had = new Set(q.checks.map((c) => c.name));
  for (const c of r.checks) if (!had.has(c.name)) say(`the check ${c.name} was added`, false);
  return out;
}

function checkChange(
  before: QualityCheck,
  after: QualityCheck,
  say: (what: string, weakens: boolean) => void
): void {
  const changed: string[] = [];
  let weakens = false;
  const fields = new Set([...Object.keys(before), ...Object.keys(after)]) as Set<
    keyof QualityCheck
  >;
  for (const f of fields) {
    const [x, y] = [before[f], after[f]].map((v) => JSON.stringify(v ?? null));
    if (x !== y) changed.push(`${f} from ${x} to ${y}`);
  }
  if (!changed.length) return;
  if (before.gate && !after.gate) weakens = true;
  if (before.scope === "all" && after.scope === "diff") weakens = true;
  if (alwaysSucceeds(after.run) && !alwaysSucceeds(before.run)) weakens = true;
  say(`the check ${before.name} changed: ${changed.join(", ")}`, weakens);
}

/** The findings accepted since; a baseline that only loses them says nothing. */
export function debtChanges(
  quality: { file: string; before: Baseline; after: Baseline },
  gate: { file: string; before: GateBaseline; after: GateBaseline }
): ControlChange[] {
  const out: ControlChange[] = [];
  for (const [check, prints] of Object.entries(quality.after.checks).sort()) {
    const known = new Set(quality.before.checks[check] || []);
    const added = prints.filter((p) => !known.has(p)).length;
    if (added)
      out.push({
        what: `${added} finding(s) of the ${check} check were accepted as debt`,
        file: quality.file,
        weakens: /secret|gitleaks|trufflehog/i.test(check),
      });
  }
  const known = new Set(gate.before.findings.map(fingerprint));
  const added = gate.after.findings.filter((f) => !known.has(fingerprint(f)));
  if (added.length)
    out.push({
      what: `${added.length} finding(s) of the gate were accepted as debt (${[...new Set(added.map((f) => `${f.code}${f.requirement ? ` ${f.requirement}` : ""}`))].slice(0, 5).join(", ")})`,
      file: gate.file,
      weakens: false,
    });
  return out;
}

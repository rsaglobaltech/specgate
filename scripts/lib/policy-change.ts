/**
 * reviewed-controls REQ-754: what a branch changed in the gate's policy, and
 * whether it lets more pass — on any branch the policy names, not only on this
 * one: the entry for `main` is not in force while the work is done.
 */
import type { ControlChange } from "../../packages/core/src/domain/ControlRecord";
import { parseYamlLite } from "../../packages/core/src/domain/YamlLite";
import { RULES, parseGatePolicy, today, type GatePolicy, type Level } from "./gate-policy";

const STRENGTH: Record<Level, number> = { off: 0, warning: 1, weakened: 2, error: 3 };

/** A name each `branches:` entry matches, read from its pattern. */
function branchNames(text: string): string[] {
  try {
    const doc = parseYamlLite(text) as { branches?: unknown } | null;
    const entries = doc && typeof doc === "object" ? doc.branches : null;
    if (!entries || typeof entries !== "object") return [];
    return Object.keys(entries).map((k) => k.replace(/^(["'])(.*)\1$/, "$2").replace(/\*+/g, "x"));
  } catch {
    return [];
  }
}

const REQUIRED: Array<[key: string, of: (p: GatePolicy) => unknown]> = [
  ["bdd", (p) => p.bdd],
  ["link", (p) => p.link],
  ["evidence", (p) => p.evidence],
  ["usage_signal", (p) => p.usageSignal?.required],
  ["approval", (p) => p.approval?.via],
];

/** The change named with each rule that moved; `weakens` when one lets more pass. */
export function policyChange(change: ControlChange, before: string, after: string): ControlChange {
  const said = new Set<string>();
  let weakens = false;
  const say = (what: string, weaker: boolean) => {
    said.add(what);
    weakens ||= weaker;
  };
  const names = [null, ...new Set([...branchNames(before), ...branchNames(after)])];
  for (const name of names) {
    const branch = name === null ? null : ({ name, from: "git" } as const);
    const was = parseGatePolicy(before, () => branch);
    const is = parseGatePolicy(after, () => branch);
    const on = name === null ? "" : ` on ${name}`;
    for (const rule of RULES) {
      const [x, y] = [was.rules[rule], is.rules[rule]];
      if (x !== y) say(`${rule} from ${x} to ${y}${on}`, STRENGTH[y] < STRENGTH[x]);
    }
    const [x, y] = [was.enforceFrom, is.enforceFrom];
    if (x !== y)
      say(
        `enforce_from from ${x ?? "nothing"} to ${y ?? "nothing"}${on}`,
        y !== undefined && y > (x ?? today())
      );
    if (name !== null) continue;
    for (const [key, of] of REQUIRED) {
      const [a, b] = [of(was), of(is)];
      if (a === b) continue;
      say(`${key} from ${a ?? "nothing"} to ${b ?? "nothing"}`, b === undefined || b === "warn");
    }
    const known = new Set((was.approval?.approvers ?? []).map((a) => a.toLowerCase()));
    const added = (is.approval?.approvers ?? []).filter((a) => !known.has(a.toLowerCase()));
    if (was.approval && added.length) say(`approvers added: ${added.join(", ")}`, true);
    const waived = (is.waivers?.length ?? 0) - (was.waivers?.length ?? 0);
    if (waived > 0) say(`${waived} waiver(s) added`, false);
  }
  // A rule that moved everywhere is said once.
  const what = [...said].filter((s) => {
    const everywhere = s.replace(/ on \S+$/, "");
    return everywhere === s || !said.has(everywhere);
  });
  return {
    ...change,
    what: what.length ? `${change.what}: ${what.join(", ")}` : change.what,
    weakens,
  };
}

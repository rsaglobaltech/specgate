/**
 * What the gate requires, as a policy the repository keeps (issue #494).
 *
 * `.specgate/gate.yaml` says how strict each part of the gate is — `error`
 * fails it, `warning` reports and passes, `off` does not run — starting from a
 * preset. Without the file the gate is `strict`, which is what `--strict`
 * always meant: a project that never wrote a policy keeps its gate.
 *
 *   preset: standard            # minimal | standard | strict
 *   rules:
 *     coverage: warning         # error | warning | off
 *   enforce_from: 2026-12-15    # until then, every error is a warning
 *
 * Read by `validate --strict` (the specification's rules) and by `check` (the
 * ids against the base branch, and the quality checks).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { parseYamlLite } from "../../packages/core/src/domain/YamlLite";
import { branchMatches, gateBranch, type GateBranch } from "./gate-branch";
import { parseWaivers, type Waiver } from "./gate-waivers";
import type { UsageSignalPolicy } from "../../packages/core/src/domain/UsageSignal";

export const GATE_POLICY_FILE = ".specgate/gate.yaml";

export const RULES = [
  "tdd",
  "scenarios",
  "requirements",
  "links",
  "coverage",
  "ids",
  "quality",
  "use_cases",
  "state_machines",
  "scope",
  "controls",
  "acceptance",
] as const;
export type Rule = (typeof RULES)[number];

export const LEVELS = ["error", "warning", "off"] as const;
/** `weakened` is a level of `controls` alone: it fails for what lets more pass and warns of the rest (REQ-754). */
export type Level = (typeof LEVELS)[number] | "weakened";

/** The levels a rule takes. */
export const levelsOf = (rule: Rule): readonly Level[] =>
  rule === "controls" ? ["error", "weakened", "warning", "off"] : LEVELS;

export const PRESETS = ["minimal", "standard", "strict"] as const;
export type Preset = (typeof PRESETS)[number];

/** What each rule checks, in the words a finding or `config keys` uses. */
export const RULE_MEANING: Record<Rule, string> = {
  tdd: "a delivered requirement has a test that names it (--strict-tdd)",
  scenarios: "every scenario can fail: real steps, capitalised keywords (--strict-scenarios)",
  requirements:
    "every requirement states an obligation, not the sentence Specgate wrote (--strict-requirements)",
  links: "every path the matrix declares exists (--strict-links)",
  coverage: "every scenario of a declared feature file is named by a test (--strict-coverage)",
  ids: "no requirement id means something else on the base branch",
  quality: "the quality checks of harness.config.yaml pass",
  use_cases:
    "every requirement names a use case of docs/specs/use-cases.md, and every use case is delivered (--strict-use-cases)",
  state_machines:
    "every state machine of docs/specs/state-machines/ starts somewhere, names states and requirements that exist, and takes no forbidden transition",
  scope:
    "every new source file is named by the design of an approved change, where one names files",
  controls:
    "no branch changes, without an approved change, what a delivered requirement says nor the controls — the guard, the gate's policy, evidence, quality settings, how the tests run (--base); weakened: fails only for what lets more pass",
  acceptance:
    "the acceptance tests a person approved are as they were approved, and pass with the project's acceptance_cmd",
};

const STRICT: Record<Rule, Level> = {
  tdd: "error",
  scenarios: "error",
  requirements: "error",
  links: "error",
  coverage: "error",
  ids: "error",
  quality: "error",
  // REQ-627: reported, not failed, until a project's catalog is written.
  use_cases: "warning",
  // REQ-637: a project with no docs/specs/state-machines/ has nothing to check.
  state_machines: "error",
  // shortcut-proof REQ-744: says nothing where no approved design names a file.
  scope: "error",
  // reviewed-controls REQ-754: no control changes on a branch without an approved change.
  controls: "error",
  // sealed-acceptance REQ-758, REQ-759: says nothing where no change sealed its acceptance tests.
  acceptance: "error",
};

/** The three starting points; `rules:` overrides any rule of the one chosen. */
export const PRESET_RULES: Record<Preset, Record<Rule, Level>> = {
  // Today's gate: everything fails it.
  strict: STRICT,
  // Coverage is a name match, not a run of the suite: reported, not failed.
  // Of the controls, what lets more pass fails; what the work itself asks for is reported.
  standard: { ...STRICT, coverage: "warning", scope: "warning", controls: "weakened" },
  // A team adopting the gate: what makes a requirement unproven fails it;
  // wording, coverage and the extras are reported.
  minimal: {
    tdd: "error",
    scenarios: "error",
    requirements: "warning",
    links: "error",
    coverage: "off",
    ids: "warning",
    quality: "warning",
    use_cases: "off",
    state_machines: "warning",
    scope: "warning",
    controls: "warning",
    acceptance: "warning",
  },
};

export interface GatePolicy {
  /** `file` when `.specgate/gate.yaml` exists, else the default. */
  readonly source: "file" | "default";
  readonly preset: Preset;
  /** Each rule's level as written, before `enforce_from`. */
  readonly rules: Readonly<Record<Rule, Level>>;
  /** `YYYY-MM-DD`: before it, every `error` is reported as a `warning`. */
  readonly enforceFrom?: string;
  /** `required`: the scenarios are executable and the gate runs them (REQ-661); absent: not set up yet. */
  readonly bdd?: "required";
  /** `strict`: a test links what it names outside its comments (REQ-800); absent: any mention. */
  readonly link?: "strict";
  /** `required`: archive refuses a requirement delivered with no before (REQ-813); absent: it names it. */
  readonly evidence?: "required";
  /**
   * REQ-890: the branch judged and the `branches:` entry that matched it
   * (`pattern` absent: none did); absent when the file has no `branches:`.
   */
  readonly branch?: GateBranch & { readonly pattern?: string };
  /** REQ-891: the findings accepted by name, each until its date. */
  readonly waivers?: readonly Waiver[];
  /** usage-signal REQ-885: each delivered scenario ships with its usage event; absent: not checked. */
  readonly usageSignal?: UsageSignalPolicy;
  /** Who may approve a change, checked in a pull request's CI (REQ-880); absent: as before. */
  readonly approval?: ApprovalPolicy;
  /** What is wrong with the file, each with its fix; empty when it reads. */
  readonly problems: ReadonlyArray<{ readonly message: string; readonly fix: string }>;
}

/** `approval: { via: github_review, approvers: [ana, luis] }` (REQ-880). */
export interface ApprovalPolicy {
  readonly via: "github_review";
  /** GitHub logins, as written. */
  readonly approvers: readonly string[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `{ via: github_review, approvers: [ana, luis] }`, the flow map YamlLite keeps as a string. */
function flowApproval(text: string): Record<string, unknown> | null {
  const t = text.trim();
  if (!t.startsWith("{") || !t.endsWith("}")) return null;
  const inner = t.slice(1, -1);
  const out: Record<string, unknown> = {};
  for (const m of inner.matchAll(/(?:^|,)\s*([\w-]+)\s*:\s*(\[[^\]]*\]|[^,]*)/g)) {
    const value = m[2].trim();
    out[m[1]] = value.startsWith("[")
      ? value
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean)
      : value;
  }
  return out;
}

/** REQ-880: the `approval:` of the policy, and what in it cannot be read. */
function readApproval(
  raw: unknown,
  problems: Array<{ message: string; fix: string }>
): ApprovalPolicy | undefined {
  const fix =
    "Write `approval: { via: github_review, approvers: [<github-login>, …] }`: the logins whose approving review on GitHub counts.";
  const doc =
    typeof raw === "string"
      ? flowApproval(raw)
      : raw && typeof raw === "object" && !Array.isArray(raw)
        ? (raw as Record<string, unknown>)
        : null;
  if (!doc) {
    problems.push({ message: "`approval:` is not a mapping", fix });
    return undefined;
  }
  const before = problems.length;
  for (const key of Object.keys(doc)) {
    if (key !== "via" && key !== "approvers") {
      problems.push({
        message: `\`approval.${key}\` is not a key of approval (via, approvers)`,
        fix: "approval takes via and approvers.",
      });
    }
  }
  const via = String(doc.via ?? "").trim();
  if (via !== "github_review") {
    problems.push({
      message: via ? `approval via \`${via}\` is not github_review` : "approval names no `via`",
      fix: "Write `via: github_review`: the approval is a review of the pull request on GitHub.",
    });
  }
  const list = doc.approvers;
  const approvers = (
    Array.isArray(list)
      ? list
      : list === undefined || list === null || list === "" || list === "[]"
        ? []
        : String(list).split(",")
  )
    .map((a) => String(a).trim().replace(/^@/, ""))
    .filter(Boolean);
  if (approvers.length === 0) {
    problems.push({
      message: "approval lists no approvers",
      fix: "List the GitHub logins whose approving review counts: `approvers: [ana, luis]`.",
    });
  }
  for (const a of approvers) {
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(a)) {
      problems.push({
        message: `approver \`${a}\` is not a GitHub login`,
        fix: "Write the login as GitHub shows it: letters, digits and hyphens.",
      });
    }
  }
  return problems.length === before ? { via: "github_review", approvers } : undefined;
}

/** The keys gate.yaml may hold; any other is a problem of the policy (REQ-604). */
export const POLICY_KEYS = [
  "preset",
  "rules",
  "enforce_from",
  "bdd",
  "link",
  "evidence",
  "trust",
  "branches",
  "waivers",
  "usage_signal",
  "approval",
];

type Problems = Array<{ message: string; fix: string }>;

/**
 * `.specgate/gate.yaml`, read; the strict default when it is not there. The
 * branch is asked of CI or git only when the file has `branches:` (REQ-890).
 */
export function readGatePolicy(projectDir: string): GatePolicy {
  const file = path.join(projectDir, GATE_POLICY_FILE);
  if (!fs.existsSync(file)) {
    return { source: "default", preset: "strict", rules: { ...STRICT }, problems: [] };
  }
  return parseGatePolicy(fs.readFileSync(file, "utf8"), () => gateBranch(projectDir));
}

/** A preset, then `rules:` over it: what the file and each `branches:` entry say. */
function readLevels(
  raw: Record<string, unknown>,
  base: { preset: Preset; rules: Record<Rule, Level> },
  problems: Problems,
  at = ""
): { preset: Preset; rules: Record<Rule, Level> } {
  let preset = base.preset;
  let presetGiven = false;
  if (raw.preset !== undefined) {
    const p = String(raw.preset);
    if ((PRESETS as readonly string[]).includes(p)) {
      preset = p as Preset;
      presetGiven = true;
    } else {
      problems.push({
        message: `${at}preset \`${p}\` is not one of ${PRESETS.join(", ")}`,
        fix: "Use preset: minimal, standard or strict.",
      });
    }
  }
  // A preset starts over: `main: { preset: strict }` is the strict gate, not the file's relaxations.
  const rules: Record<Rule, Level> = presetGiven ? { ...PRESET_RULES[preset] } : { ...base.rules };
  if (raw.rules !== undefined) {
    if (!raw.rules || typeof raw.rules !== "object" || Array.isArray(raw.rules)) {
      problems.push({
        message: `${at}\`rules:\` is not a mapping`,
        fix: "Write one rule per line under it, e.g. `  coverage: warning`.",
      });
    } else {
      for (const [name, value] of Object.entries(raw.rules as Record<string, unknown>)) {
        if (!(RULES as readonly string[]).includes(name)) {
          problems.push({
            message: `${at}\`${name}\` is not a rule of the gate`,
            fix: `The rules are ${RULES.join(", ")}.`,
          });
          continue;
        }
        const level = String(value);
        const levels = levelsOf(name as Rule);
        if (!(levels as readonly string[]).includes(level)) {
          const or = (list: string[]) => `${list.slice(0, -1).join(", ")} or ${list.at(-1)}`;
          problems.push({
            message: `${at}rule ${name} is \`${level}\`, not ${or([...levels])}`,
            fix: `Write ${or(levels.map((l) => `\`${name}: ${l}\``))}.`,
          });
          continue;
        }
        rules[name as Rule] = level as Level;
      }
    }
  }
  return { preset, rules };
}

/** `enforce_from`, when it is a date; a problem when it is not. */
function readDate(raw: unknown, problems: Problems, at = ""): string | undefined {
  if (raw === undefined) return undefined;
  const d = String(raw);
  if (DATE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`))) return d;
  problems.push({
    message: `${at}enforce_from \`${d}\` is not a date`,
    fix: "Write it as YYYY-MM-DD, e.g. enforce_from: 2026-12-15.",
  });
  return undefined;
}

interface Levels {
  preset: Preset;
  rules: Record<Rule, Level>;
  enforceFrom?: string;
  branch?: GatePolicy["branch"];
}

/**
 * REQ-890: `branches:` — every entry checked, the first that matches the
 * branch applied over the file's policy. `branchOf` is called only when the
 * file has entries.
 */
function applyBranches(
  raw: unknown,
  file: Levels,
  branchOf: () => GateBranch | null,
  problems: Problems
): Levels {
  if (raw === undefined) return file;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    problems.push({
      message: "`branches:` is not a mapping",
      fix: "Write one branch or pattern per line under it, e.g. `  main:` with `    preset: strict` indented under it.",
    });
    return file;
  }
  const entries: Array<Levels & { pattern: string }> = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const pattern = key.replace(/^(["'])(.*)\1$/, "$2");
    const at = `branches.${pattern}: `;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      problems.push({
        message: `branches.${pattern} is not a mapping`,
        fix: `Write its preset, rules or enforce_from indented under \`${key}:\`, one per line — not \`{ … }\`.`,
      });
      continue;
    }
    const entry = value as Record<string, unknown>;
    for (const k of Object.keys(entry)) {
      if (!["preset", "rules", "enforce_from"].includes(k)) {
        problems.push({
          message: `${at}\`${k}\` is not a key of a branch's policy`,
          fix: "A branch takes preset, rules and enforce_from.",
        });
      }
    }
    entries.push({
      pattern,
      ...readLevels(entry, file, problems, at),
      enforceFrom: readDate(entry.enforce_from, problems, at) ?? file.enforceFrom,
    });
  }
  if (entries.length === 0) return file;
  const branch = branchOf();
  if (!branch) return file;
  const hit = entries.find((e) => branchMatches(e.pattern, branch.name));
  if (!hit) return { ...file, branch: { ...branch } };
  return {
    preset: hit.preset,
    rules: hit.rules,
    enforceFrom: hit.enforceFrom,
    branch: { ...branch, pattern: hit.pattern },
  };
}

/**
 * The policy a file's text says, and what in it cannot be read. `branchOf`
 * names the branch judged, for `branches:` (REQ-890).
 */
export function parseGatePolicy(
  text: string,
  branchOf: () => GateBranch | null = () => null
): GatePolicy {
  const problems: Array<{ message: string; fix: string }> = [];
  let doc: Record<string, unknown> = {};
  try {
    const parsed = parseYamlLite(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) doc = parsed;
    else
      problems.push({
        message: "it is not a mapping",
        fix: "Write `preset: standard` on its first line.",
      });
  } catch (e) {
    problems.push({ message: `it is not YAML: ${(e as Error).message}`, fix: "Fix the YAML." });
  }

  for (const key of Object.keys(doc)) {
    if (!POLICY_KEYS.includes(key)) {
      problems.push({
        message: `\`${key}\` is not a key of the gate policy`,
        fix: `The keys are ${POLICY_KEYS.join(", ")}.`,
      });
    }
  }

  const own = readLevels(doc, { preset: "strict", rules: { ...STRICT } }, problems);
  // REQ-890: a branch's entry over the file's own policy.
  const { preset, rules, enforceFrom, branch } = applyBranches(
    doc.branches,
    { ...own, enforceFrom: readDate(doc.enforce_from, problems) },
    branchOf,
    problems
  );
  // REQ-891: the findings accepted by name, each until its date.
  const waivers = parseWaivers(doc.waivers, problems);

  const bdd = String(doc.bdd ?? "").trim() === "required" ? ("required" as const) : undefined;
  // REQ-801: how a test links a requirement — any mention, or outside its comments.
  let link: "strict" | undefined;
  if (doc.link !== undefined) {
    const l = String(doc.link).trim();
    if (l === "strict") link = "strict";
    else if (l !== "mention") {
      problems.push({
        message: `link \`${l}\` is not mention or strict`,
        fix: "Write `link: strict` (a comment naming a requirement does not link its test) or `link: mention`.",
      });
    }
  }
  // REQ-813: whether a requirement delivered with no before stops the archive.
  let evidence: "required" | undefined;
  if (doc.evidence !== undefined) {
    const e = String(doc.evidence).trim();
    if (e === "required") evidence = "required";
    else if (e !== "optional") {
      problems.push({
        message: `evidence \`${e}\` is not required or optional`,
        fix: "Write `evidence: required` (archive refuses a requirement with no before) or `evidence: optional`.",
      });
    }
  }
  const usageSignal =
    doc.usage_signal === undefined ? undefined : readUsageSignal(doc.usage_signal, problems);
  const approval = doc.approval !== undefined ? readApproval(doc.approval, problems) : undefined;
  return {
    source: "file",
    preset,
    rules,
    enforceFrom,
    ...(bdd ? { bdd } : {}),
    ...(link ? { link } : {}),
    ...(evidence ? { evidence } : {}),
    ...(branch ? { branch } : {}),
    ...(waivers.length ? { waivers } : {}),
    ...(usageSignal ? { usageSignal } : {}),
    ...(approval ? { approval } : {}),
    problems,
  };
}

const USAGE_SIGNAL_KEYS = ["required", "calls", "paths"];

/**
 * usage-signal REQ-885: `usage_signal:` — `required: true | warn`, the
 * `calls:` that emit a usage event, the `paths:` where the code is. Not a
 * rule of `rules:`: without its calls and paths a finding cannot be acted on,
 * so no preset turns it on. Undefined when any part of it cannot be read.
 */
function readUsageSignal(
  value: unknown,
  problems: Array<{ message: string; fix: string }>
): UsageSignalPolicy | undefined {
  const example =
    'usage_signal:\n  required: warn\n  calls: ["analytics.track("]\n  paths: ["src/**"]';
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    problems.push({
      message: "usage_signal is not a mapping",
      fix: `Write it as a mapping: ${example}`,
    });
    return undefined;
  }
  const map = value as Record<string, unknown>;
  const before = problems.length;
  for (const key of Object.keys(map)) {
    if (!USAGE_SIGNAL_KEYS.includes(key)) {
      problems.push({
        message: `\`${key}\` is not a key of usage_signal`,
        fix: "Its keys are required, calls and paths.",
      });
    }
  }
  const required = String(map.required ?? "").trim();
  if (required !== "true" && required !== "warn") {
    problems.push({
      message: `usage_signal.required \`${required}\` is not true or warn`,
      fix: "Write `required: warn` (a missing signal is reported) or `required: true` (it fails the gate).",
    });
  }
  const list = (name: "calls" | "paths") => {
    const v = map[name];
    const items = Array.isArray(v) ? v.map((x) => String(x ?? "").trim()) : [];
    if (items.length === 0 || items.some((x) => !x)) {
      problems.push({
        message:
          name === "calls"
            ? "usage_signal.calls is not a list of calls"
            : "usage_signal.paths is not a list of paths",
        fix:
          name === "calls"
            ? 'List the calls that emit a usage event in your code, e.g. `calls: ["posthog.capture(", "analytics.track("]`.'
            : 'List where your code is, not its tests, e.g. `paths: ["src/**"]`.',
      });
    }
    return items;
  };
  const calls = list("calls");
  const paths = list("paths");
  if (problems.length > before) return undefined;
  return { required: required as "true" | "warn", calls, paths };
}

/** Today, as `YYYY-MM-DD`; `SPECGATE_TODAY` stands in for the clock in tests. */
export function today(): string {
  const fixed = process.env.SPECGATE_TODAY;
  return fixed && DATE.test(fixed) ? fixed : new Date().toISOString().slice(0, 10);
}

/** Whether the policy's errors are still reported as warnings today. */
export function notEnforcedYet(policy: GatePolicy, on = today()): boolean {
  return !!policy.enforceFrom && on < policy.enforceFrom;
}

/** A rule's level today: `enforce_from` turns what fails into a `warning` until its date. */
export function levelOf(policy: GatePolicy, rule: Rule, on = today()): Level {
  const level = policy.rules[rule];
  return (level === "error" || level === "weakened") && notEnforcedYet(policy, on)
    ? "warning"
    : level;
}

/** One line for `check` and `ci status`: where the policy comes from and what it relaxes. */
export function describePolicy(policy: GatePolicy, on = today()): string {
  const relaxed = RULES.filter((r) => levelOf(policy, r, on) !== "error").map(
    (r) => `${r} ${levelOf(policy, r, on)}`
  );
  // REQ-890: which branch, and the entry of `branches:` that applied.
  const branch = !policy.branch
    ? ""
    : policy.branch.pattern
      ? `, branch ${policy.branch.name} → ${policy.branch.pattern}`
      : `, branch ${policy.branch.name}, no entry of branches: matches`;
  const where =
    policy.source === "file"
      ? `${GATE_POLICY_FILE} (${policy.preset}${branch})`
      : "strict — no gate.yaml";
  const until = notEnforcedYet(policy, on)
    ? `, errors reported as warnings until ${policy.enforceFrom}`
    : "";
  return `${where}${relaxed.length && !notEnforcedYet(policy, on) ? `: ${relaxed.join(", ")}` : ""}${until}`;
}

/**
 * The file `specgate init` writes: the standard preset, every rule shown, and
 * `bdd: required` when the project has a runner for its feature files
 * (REQ-663); without one the line stays a comment, the gate warning
 * `bdd_not_set_up` until `specgate migrate bdd`.
 */
export function gatePolicyTemplate(opts: { bdd?: boolean } = {}): string {
  const width = Math.max(...RULES.map((r) => `${r}: ${PRESET_RULES.standard[r]}`.length));
  const lines = [
    "# What the gate requires — `specgate check` and `validate --strict` read it.",
    "# preset: minimal | standard | strict. Each rule: error (fails the gate),",
    "# warning (reported, passes) or off (not run); controls also takes weakened.",
    "# Docs: docs/gate (the gate guide).",
    "preset: standard",
    "rules:",
    ...RULES.map(
      (r) => `  ${`${r}: ${PRESET_RULES.standard[r]}`.padEnd(width)}  # ${RULE_MEANING[r]}`
    ),
    "# enforce_from: 2026-12-31   # until then, every error is reported as a warning",
    "# The scenarios are feature files a runner checks (bdd_cmd), before any code (REQ-661).",
    opts.bdd
      ? "bdd: required"
      : "# bdd: required   # once a runner runs them: specgate migrate bdd",
    "# link: strict   # a test links a requirement by its code, its name or a tag — not a comment",
    "# evidence: required   # archive refuses a requirement delivered with no before (specgate evidence before)",
    "# Each delivered scenario ships with a usage event naming its SCN id (or REQ id); off unless written.",
    "# usage_signal:",
    "#   required: warn   # or true: a delivered scenario with no signal fails the gate",
    '#   calls: ["analytics.track(", "posthog.capture("]   # the calls that emit a usage event',
    '#   paths: ["src/**"]   # where the code is; test files never count',
    "# approval: { via: github_review, approvers: [<github-login>] }   # in a pull request's CI, a change approved on the branch needs their approving review",
    "",
  ];
  return lines.join("\n");
}

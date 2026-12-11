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
export type Level = (typeof LEVELS)[number];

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
    "what the branch changes in the controls — the guard, the gate's policy, approvals, evidence — is named for the person who reviews it (--base)",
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
  // branch-controls REQ-754: reported for the reviewer; who approved cannot be told from a branch.
  controls: "warning",
  // sealed-acceptance REQ-758, REQ-759: says nothing where no change sealed its acceptance tests.
  acceptance: "error",
};

/** The three starting points; `rules:` overrides any rule of the one chosen. */
export const PRESET_RULES: Record<Preset, Record<Rule, Level>> = {
  // Today's gate: everything fails it.
  strict: STRICT,
  // Coverage is a name match, not a run of the suite: reported, not failed.
  standard: { ...STRICT, coverage: "warning", scope: "warning" },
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

/** `.specgate/gate.yaml`, read; the strict default when it is not there. */
export function readGatePolicy(projectDir: string): GatePolicy {
  const file = path.join(projectDir, GATE_POLICY_FILE);
  if (!fs.existsSync(file)) {
    return { source: "default", preset: "strict", rules: { ...STRICT }, problems: [] };
  }
  return parseGatePolicy(fs.readFileSync(file, "utf8"));
}

/** The policy a file's text says, and what in it cannot be read. */
export function parseGatePolicy(text: string): GatePolicy {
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
    if (
      !["preset", "rules", "enforce_from", "bdd", "link", "evidence", "trust", "approval"].includes(
        key
      )
    ) {
      problems.push({
        message: `\`${key}\` is not a key of the gate policy`,
        fix: "The keys are preset, rules, enforce_from, bdd, link, evidence, trust and approval.",
      });
    }
  }

  let preset: Preset = "strict";
  if (doc.preset !== undefined) {
    const p = String(doc.preset);
    if ((PRESETS as readonly string[]).includes(p)) preset = p as Preset;
    else {
      problems.push({
        message: `preset \`${p}\` is not one of ${PRESETS.join(", ")}`,
        fix: "Use preset: minimal, standard or strict.",
      });
    }
  }

  const rules: Record<Rule, Level> = { ...PRESET_RULES[preset] };
  if (doc.rules !== undefined) {
    if (!doc.rules || typeof doc.rules !== "object" || Array.isArray(doc.rules)) {
      problems.push({
        message: "`rules:` is not a mapping",
        fix: "Write one rule per line under it, e.g. `  coverage: warning`.",
      });
    } else {
      for (const [name, value] of Object.entries(doc.rules as Record<string, unknown>)) {
        if (!(RULES as readonly string[]).includes(name)) {
          problems.push({
            message: `\`${name}\` is not a rule of the gate`,
            fix: `The rules are ${RULES.join(", ")}.`,
          });
          continue;
        }
        const level = String(value);
        if (!(LEVELS as readonly string[]).includes(level)) {
          problems.push({
            message: `rule ${name} is \`${level}\`, not error, warning or off`,
            fix: `Write \`${name}: error\`, \`${name}: warning\` or \`${name}: off\`.`,
          });
          continue;
        }
        rules[name as Rule] = level as Level;
      }
    }
  }

  let enforceFrom: string | undefined;
  if (doc.enforce_from !== undefined) {
    const d = String(doc.enforce_from);
    if (DATE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`))) enforceFrom = d;
    else {
      problems.push({
        message: `enforce_from \`${d}\` is not a date`,
        fix: "Write it as YYYY-MM-DD, e.g. enforce_from: 2026-12-15.",
      });
    }
  }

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
  const approval = doc.approval !== undefined ? readApproval(doc.approval, problems) : undefined;
  return {
    source: "file",
    preset,
    rules,
    enforceFrom,
    ...(bdd ? { bdd } : {}),
    ...(link ? { link } : {}),
    ...(evidence ? { evidence } : {}),
    ...(approval ? { approval } : {}),
    problems,
  };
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

/** A rule's level today: `enforce_from` turns an `error` into a `warning` until its date. */
export function levelOf(policy: GatePolicy, rule: Rule, on = today()): Level {
  const level = policy.rules[rule];
  return level === "error" && notEnforcedYet(policy, on) ? "warning" : level;
}

/** One line for `check` and `ci status`: where the policy comes from and what it relaxes. */
export function describePolicy(policy: GatePolicy, on = today()): string {
  const relaxed = RULES.filter((r) => levelOf(policy, r, on) !== "error").map(
    (r) => `${r} ${levelOf(policy, r, on)}`
  );
  const where =
    policy.source === "file" ? `${GATE_POLICY_FILE} (${policy.preset})` : "strict — no gate.yaml";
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
    "# warning (reported, passes) or off (not run). Docs: docs/gate (the gate guide).",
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
    "# approval: { via: github_review, approvers: [<github-login>] }   # in a pull request's CI, a change approved on the branch needs their approving review",
    "",
  ];
  return lines.join("\n");
}

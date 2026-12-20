/**
 * Reader for `harness.config.yaml` — optional per-project defaults for
 * `specgate harness run`, so the test command and agent invocation do not have
 * to be retyped on every run.
 *
 * Format:
 *   harness_version: 1
 *   agent: "opencode run \"$(cat {prompt_file})\""
 *   test_cmd: "mvn -B test"
 *   max_attempts: 3
 *   concurrency: 1
 *   prompt_prefix: "Role: Lead Architect. Hexagonal arch is non-negotiable."
 *   # or, for a multi-line prefix (parseYamlLite has no block scalar support):
 *   prompt_prefix_file: ./.harness/prompt-prefix.md
 *
 * `prompt_prefix` is prepended to every per-requirement prompt the harness
 * hands the agent. It is the natural home for your universal Role / Active
 * Project Boundary / Execution Policy directives — the bits a hand-crafted
 * "base prompt" used to carry — so they ride along on every REQ without
 * being duplicated.
 *
 * Every key is optional. CLI flags always override the file.
 *
 * Pure-ish module: reads `prompt_prefix_file` when present. No logging, no
 * process.exit. Throws on malformed YAML or a missing prefix file.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { YamlDocument, parseYamlLite } from "../domain/YamlLite";
import { HarnessSettings, TIMEOUT_KINDS, type TimeoutKind } from "../domain/HarnessConfig";
import { readQuality } from "../domain/QualityChecks";
import { readSandbox } from "../domain/Sandbox";
import type { TokenPrices } from "../domain/RunBudget";
import { PROMPT_PROFILES, type PromptProfile } from "../domain/AgentPrompt";

export const HARNESS_CONFIG_FILE = "harness.config.yaml";

/** Everything `harness run` needs, after the file and the flags are merged. */
// The settings shape is domain, not a property of this file format; re-exported
// so the reader's existing importers keep one import site.
export { HarnessSettings } from "../domain/HarnessConfig";

/** Every key this reader understands. Anything else is rejected, not ignored. */
export const KNOWN_KEYS = new Set([
  "harness_version",
  "agent",
  "agent_profile",
  "test_cmd",
  // REQ-513, REQ-511, REQ-518: what `check --affected` runs, what makes it run
  // everything, and whether the architecture check and the tests run side by side.
  "test_cmd_affected",
  "full_on",
  "gate_parallel",
  "arch_cmd",
  // REQ-661: the command that runs the feature files, `{tags}` the scenarios to run.
  "bdd_cmd",
  // sealed-acceptance REQ-759: the command that runs the approved acceptance tests, `{files}` their paths.
  "acceptance_cmd",
  "draft_profile",
  // ADR-0028 points 3-4 (REQ-231): the SARIF the architecture tool writes.
  "arch_sarif",
  "setup_cmd",
  "max_attempts",
  "concurrency",
  "push",
  "remote",
  "pr_cmd",
  "prompt_prefix",
  "prompt_prefix_file",
  "attempt_profiles",
  "review_profile",
  // REQ-532, REQ-535: the work split into lanes, and a cost ceiling per requirement.
  "lanes",
  "max_cost_usd",
  // REQ-584, REQ-585, REQ-587: time per kind of command, the run's budget, and the agent's environment.
  "timeouts",
  "max_run_cost_usd",
  "max_tokens",
  "require_known_cost",
  "agent_env",
  // REQ-588, REQ-589: the agent in a container, and one download cache for every worktree.
  "sandbox",
  "dependency_cache",
  "protected_paths",
  "protected_paths_extra",
  "allow_paths",
  "message_report",
  "e2e_dir",
  // REQ-678: where the running app is reached.
  "app_url",
  "prompt_precedents",
  // prompt-profiles REQ-870: guided or lean.
  "prompt_profile",
  "adversary_profile",
  // ADR-0040: the quality and security checks, and the thresholds Specgate measures.
  "quality",
  "diff_coverage",
  "mutation_score",
  "checks",
  "commit_types",
  // REQ-334: behaviour changed without a specification — reported, or a gate.
  "drift",
  // ADR-0045: who holds each role, and which layers need their approvals.
  "roles",
  "approvals",
]);

/**
 * One entry of `.harness/profiles.yaml`, as far as the readers below look.
 * Every field is `unknown` because each reader decides for itself what a bad
 * value means — fatal for `agent`, ignored for `cost_per_run_hint`.
 */
interface HarnessProfile {
  agent?: unknown;
  match?: unknown;
  cost_per_run_hint?: unknown;
  advisory?: unknown;
  price_per_input_token?: unknown;
  price_per_output_token?: unknown;
  price_per_cache_read_token?: unknown;
  price_per_cache_write_token?: unknown;
}

/** The `profiles:` mapping of `.harness/profiles.yaml`, by profile name. */
type HarnessProfiles = Record<string, HarnessProfile | null | undefined>;

/**
 * A one-line mapping — \`timeouts: { agent: 1800, tests: 300 }\` — which the
 * YAML reader keeps as text: read here, for the keys that take one (REQ-584,
 * REQ-588). Anything else is returned as it was.
 */
function flowMapping(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (!text.startsWith("{") || !text.endsWith("}") || text.startsWith("{{")) return value;
  const out: Record<string, string | number | boolean> = {};
  for (const part of text.slice(1, -1).split(",")) {
    const item = part.trim();
    if (!item) continue;
    const at = item.indexOf(":");
    if (at <= 0) return value;
    const key = item
      .slice(0, at)
      .trim()
      .replace(/^["']|["']$/g, "");
    const raw = item
      .slice(at + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    out[key] = /^-?\d+(\.\d+)?$/.test(raw)
      ? Number(raw)
      : raw === "true"
        ? true
        : raw === "false"
          ? false
          : raw;
  }
  return out;
}

export function readHarnessConfig(projectDir: string): Partial<HarnessSettings> | null {
  const filePath = path.join(projectDir, HARNESS_CONFIG_FILE);
  if (!fs.existsSync(filePath)) return null;

  const parsed = parseYamlLite(fs.readFileSync(filePath, "utf8"));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Invalid ${HARNESS_CONFIG_FILE}: root must be a mapping`);
  }

  const config: Partial<HarnessSettings> = {};
  if (parsed.agent !== undefined) config.agent = String(parsed.agent);
  if (
    ["quality", "diff_coverage", "mutation_score", "checks", "commit_types"].some(
      (k) => parsed[k] !== undefined
    )
  ) {
    const quality = readQuality(parsed as Record<string, unknown>);
    if (quality.errors.length > 0) {
      throw new Error(
        `${HARNESS_CONFIG_FILE}: the quality checks cannot be read:\n  ${quality.errors.join("\n  ")}`
      );
    }
    config.quality = quality.config;
  }
  // Opt-in (D2): show the agent an accepted requirement from the same bounded
  // context. Off by default because it costs prompt budget and says nothing
  // useful until a project has verified work to point at.
  // D3: the adversary. Resolved here for the same reason as the ladder — a
  // worker process must not resolve a profile differently from its parent.
  if (parsed.adversary_profile !== undefined) {
    const name = String(parsed.adversary_profile).trim();
    if (name) {
      const agent = resolveProfileAgent(projectDir, name);
      if (!isAdvisoryProfile(projectDir, name)) {
        throw new Error(
          `.harness/profiles.yaml: profile '${name}' is used as adversary_profile but does ` +
            "not declare `advisory: true`.\n" +
            "Fix: add `advisory: true` to it. The adversary's writes are discarded so its " +
            "probe cannot reach the branch — a profile whose work you expect to be kept is " +
            "not an adversary."
        );
      }
      config.adversaryProfile = name;
      config.profileAgents = { ...(config.profileAgents || {}), [name]: agent };
    }
  }
  if (parsed.prompt_precedents !== undefined) {
    config.promptPrecedents = /^(1|true|yes|on)$/i.test(String(parsed.prompt_precedents).trim());
  }
  if (parsed.prompt_profile !== undefined) {
    const profile = String(parsed.prompt_profile).trim();
    if (!(PROMPT_PROFILES as readonly string[]).includes(profile)) {
      throw new Error(
        `${HARNESS_CONFIG_FILE}: prompt_profile is \`guided\` or \`lean\`, not '${profile}'.\n` +
          "Fix: write `prompt_profile: guided` (the full prompt, the default) or `prompt_profile: lean`."
      );
    }
    config.promptProfile = profile as PromptProfile;
  }
  if (parsed.test_cmd !== undefined) config.testCmd = String(parsed.test_cmd);
  if (parsed.test_cmd_affected !== undefined) {
    config.testCmdAffected = String(parsed.test_cmd_affected);
  }
  if (parsed.full_on !== undefined) {
    if (!Array.isArray(parsed.full_on)) {
      throw new Error(
        `${HARNESS_CONFIG_FILE}: full_on must be a list of globs.\n` +
          'Fix: write it as a YAML sequence, one glob per line, e.g. - "src/generated/**".'
      );
    }
    config.fullOn = parsed.full_on.map((v: unknown) => String(v));
  }
  if (parsed.gate_parallel !== undefined) {
    config.gateParallel = !/^(0|false|no|off)$/i.test(String(parsed.gate_parallel).trim());
  }
  if (parsed.arch_cmd !== undefined) config.archCmd = String(parsed.arch_cmd);
  if (parsed.bdd_cmd !== undefined) config.bddCmd = String(parsed.bdd_cmd);
  if (parsed.draft_profile !== undefined) config.draftProfile = String(parsed.draft_profile);
  if (parsed.arch_sarif !== undefined) config.archSarif = String(parsed.arch_sarif);
  if (parsed.setup_cmd !== undefined) config.setupCmd = String(parsed.setup_cmd);
  if (parsed.max_attempts !== undefined) {
    const n = Number(parsed.max_attempts);
    if (!Number.isInteger(n) || n < 1) {
      throw new Error(`Invalid ${HARNESS_CONFIG_FILE}: max_attempts must be a positive integer`);
    }
    config.maxAttempts = n;
  }

  // How many requirements may be in flight at once. 1 keeps the loop exactly
  // as it has always been — see the comment on `runLevels` in run.ts for why
  // that default is deliberate rather than timid.
  if (parsed.concurrency !== undefined) {
    const n = Number(parsed.concurrency);
    if (!Number.isInteger(n) || n < 1) {
      throw new Error(`Invalid ${HARNESS_CONFIG_FILE}: concurrency must be a positive integer`);
    }
    config.concurrency = n;
  }

  if (parsed.push !== undefined) config.push = parsed.push === true || parsed.push === "true";
  if (parsed.remote !== undefined) config.remote = String(parsed.remote);
  if (parsed.pr_cmd !== undefined) config.prCmd = String(parsed.pr_cmd);

  // prompt_prefix_file wins over inline prompt_prefix when both are set —
  // file is the realistic source for the multi-line bootstrap directives.
  if (parsed.prompt_prefix_file !== undefined) {
    const rel = String(parsed.prompt_prefix_file);
    const abs = path.resolve(projectDir, rel);
    if (!fs.existsSync(abs)) {
      throw new Error(
        `${HARNESS_CONFIG_FILE}: prompt_prefix_file not found at ${rel} (resolved to ${abs})`
      );
    }
    config.promptPrefix = fs.readFileSync(abs, "utf8");
  } else if (parsed.prompt_prefix !== undefined) {
    config.promptPrefix = String(parsed.prompt_prefix);
  }

  // `agent_profile` names an entry in .harness/profiles.yaml. It exists so a
  // team can commit the agent commands it uses — local, CI, a different vendor
  // — and pick one by name, instead of committing a single default that
  // somebody eventually pays for by accident.
  //
  // An explicit `agent:` wins: the narrower statement beats the indirection.
  // A1: which paths the agent may not modify, and the explicit exceptions.
  // Both are lists of globs; a malformed value is rejected rather than ignored,
  // because a guard that silently protects nothing is worse than no guard.
  if (parsed.protected_paths !== undefined) {
    config.protectedPaths = asStringList(parsed.protected_paths, "protected_paths");
  }
  if (parsed.protected_paths_extra !== undefined) {
    config.protectedPathsExtra = asStringList(
      parsed.protected_paths_extra,
      "protected_paths_extra"
    );
  }
  if (parsed.allow_paths !== undefined) {
    config.allowPaths = asStringList(parsed.allow_paths, "allow_paths");
  }

  // F5: where the runner writes its `--format message` stream, for projects
  // whose test command the harness cannot safely rewrite (`npm test` may well
  // run Cucumber, and there is no way to know from here).
  if (parsed.e2e_dir !== undefined) config.e2eDir = String(parsed.e2e_dir).trim();
  if (parsed.app_url !== undefined) config.appUrl = String(parsed.app_url).trim();
  if (parsed.drift !== undefined) {
    const drift = String(parsed.drift).trim();
    if (drift !== "report" && drift !== "gate" && drift !== "off") {
      throw new Error(`${HARNESS_CONFIG_FILE}: drift must be report, gate or off, not ${drift}.`);
    }
    config.drift = drift as "report" | "gate" | "off";
  }
  if (parsed.message_report !== undefined) {
    config.messageReport = String(parsed.message_report);
  }

  if (config.agent === undefined && parsed.agent_profile !== undefined) {
    config.agent = resolveProfileAgent(projectDir, String(parsed.agent_profile));
    config.agentProfile = String(parsed.agent_profile);
  }

  // The roles ladder: a profile per attempt, and an advisory reviewer that runs
  // before each retry. Resolved to commands here, once, so a worker process
  // cannot resolve a profile differently from the parent that dispatched it.
  if (parsed.attempt_profiles !== undefined) {
    const names = asStringList(parsed.attempt_profiles, "attempt_profiles");
    config.attemptProfiles = names;
    config.profileAgents = { ...(config.profileAgents || {}) };
    for (const name of names) {
      config.profileAgents[name] = resolveProfileAgent(projectDir, name);
    }
  }

  // REQ-559: the tester and implementer sessions are `lanes:`; `roles:` names
  // who holds product, architect and developer (ADR-0045). 0.35 wrote the
  // lanes under `roles:`, as a list: refused with the way out, never guessed.
  if (Array.isArray(parsed.roles)) {
    throw new Error(
      `Invalid ${HARNESS_CONFIG_FILE}: roles is a list.\n` +
        "Fix: the tester and implementer sessions are `lanes: [tester, implementer]` since 1.0 — " +
        "rename the key, or run `specgate migrate 1.0`. `roles:` names who holds product, architect and developer."
    );
  }
  if (parsed.lanes !== undefined) config.lanes = readLanes(parsed.lanes);

  if (parsed.max_cost_usd !== undefined) {
    const usd = Number(parsed.max_cost_usd);
    if (!Number.isFinite(usd) || usd <= 0) {
      throw new Error(
        `Invalid ${HARNESS_CONFIG_FILE}: max_cost_usd must be a positive number of dollars`
      );
    }
    config.maxCostUsd = usd;
  }

  if (parsed.max_run_cost_usd !== undefined) {
    const usd = Number(parsed.max_run_cost_usd);
    if (!Number.isFinite(usd) || usd <= 0) {
      throw new Error(
        `Invalid ${HARNESS_CONFIG_FILE}: max_run_cost_usd must be a positive number of dollars`
      );
    }
    config.maxRunCostUsd = usd;
  }
  if (parsed.max_tokens !== undefined) {
    const n = Number(parsed.max_tokens);
    if (!Number.isInteger(n) || n <= 0) {
      throw new Error(`Invalid ${HARNESS_CONFIG_FILE}: max_tokens must be a positive whole number`);
    }
    config.maxTokens = n;
  }
  if (parsed.require_known_cost !== undefined) {
    config.requireKnownCost =
      parsed.require_known_cost === true || parsed.require_known_cost === "true";
  }
  if (parsed.timeouts !== undefined) {
    const t = flowMapping(parsed.timeouts);
    if (!t || typeof t !== "object" || Array.isArray(t)) {
      throw new Error(
        `Invalid ${HARNESS_CONFIG_FILE}: timeouts is a mapping of ${TIMEOUT_KINDS.join(", ")} to seconds`
      );
    }
    const out: Partial<Record<TimeoutKind, number>> = {};
    for (const [kind, value] of Object.entries(t as Record<string, unknown>)) {
      if (!TIMEOUT_KINDS.includes(kind as TimeoutKind)) {
        throw new Error(
          `Invalid ${HARNESS_CONFIG_FILE}: timeouts.${kind} is not one of ${TIMEOUT_KINDS.join(", ")}`
        );
      }
      const n = Number(value);
      if (!Number.isInteger(n) || n <= 0) {
        throw new Error(
          `Invalid ${HARNESS_CONFIG_FILE}: timeouts.${kind} must be a positive number of seconds`
        );
      }
      out[kind as TimeoutKind] = n;
    }
    config.timeouts = out;
  }
  if (parsed.sandbox !== undefined) {
    try {
      config.sandbox = readSandbox(flowMapping(parsed.sandbox));
    } catch (e) {
      throw new Error(`Invalid ${HARNESS_CONFIG_FILE}: ${(e as Error).message}`);
    }
  }
  if (parsed.dependency_cache !== undefined) {
    config.dependencyCache = parsed.dependency_cache === true || parsed.dependency_cache === "true";
  }
  if (parsed.agent_env !== undefined) {
    if (!Array.isArray(parsed.agent_env)) {
      throw new Error(`Invalid ${HARNESS_CONFIG_FILE}: agent_env is a list of variable names`);
    }
    config.agentEnv = parsed.agent_env.map((v: unknown) => String(v).trim()).filter(Boolean);
  }

  if (parsed.review_profile !== undefined) {
    const name = String(parsed.review_profile);
    const agent = resolveProfileAgent(projectDir, name);
    if (!isAdvisoryProfile(projectDir, name)) {
      throw new Error(
        `.harness/profiles.yaml: profile '${name}' is used as review_profile but does not ` +
          "declare `advisory: true`.\n" +
          "Fix: add `advisory: true` to it. A reviewer that is not marked advisory would have " +
          "its work gated and committed, which is not what a reviewer is for."
      );
    }
    config.reviewProfile = name;
    config.profileAgents = { ...(config.profileAgents || {}), [name]: agent };
  }

  // C1: what each profile says a run of it costs. Read once, from the same
  // file the agents come from.
  const hints = readCostHints(projectDir);
  if (Object.keys(hints).length > 0) config.costPerRunHint = hints;

  // D1: a profile selected by `match:` still needs its command resolved, and
  // nothing names it in `harness.config.yaml` — that is the point of matching.
  const rules = readProfileRules(projectDir);
  if (rules.length > 0) {
    config.profileRules = rules;
    config.profileAgents = { ...(config.profileAgents || {}) };
    for (const rule of rules) {
      if (!config.profileAgents[rule.name]) {
        config.profileAgents[rule.name] = resolveProfileAgent(projectDir, rule.name);
      }
    }
  }

  // Anything left is a key nobody reads. Silently ignoring it is how the HIE
  // pilot ended up configured against a feature that did not exist: the file
  // named a profile, the CLI never looked, and `harness run` reported no agent
  // configured while the config plainly declared one.
  const unknown = Object.keys(parsed).filter((k) => !KNOWN_KEYS.has(k));
  if (unknown.length > 0) {
    throw new Error(
      `${HARNESS_CONFIG_FILE}: unknown key(s): ${unknown.join(", ")}.\n` +
        `Known keys: ${[...KNOWN_KEYS].sort().join(", ")}.\n` +
        "Fix: remove the key, or correct the spelling. A key nobody reads is worse " +
        "than a missing one, because the file looks configured."
    );
  }

  return config;
}

/**
 * Resolve a named profile from `.harness/profiles.yaml` to its agent command.
 */
export function resolveProfileAgent(projectDir: string, profileName: string): string {
  const profilesPath = path.join(projectDir, ".harness", "profiles.yaml");
  if (!fs.existsSync(profilesPath)) {
    throw new Error(
      `${HARNESS_CONFIG_FILE}: agent_profile '${profileName}' needs .harness/profiles.yaml, ` +
        `which does not exist.\n` +
        "Fix: create it, or set `agent:` directly in harness.config.yaml."
    );
  }
  const doc = parseYamlLite(fs.readFileSync(profilesPath, "utf8")) || {};
  const profiles = (doc.profiles || {}) as HarnessProfiles;
  const profile = profiles[profileName];
  if (!profile || !profile.agent) {
    const available = Object.keys(profiles);
    throw new Error(
      `.harness/profiles.yaml: no profile '${profileName}' with an \`agent\`.\n` +
        (available.length
          ? `Available: ${available.join(", ")}.`
          : "The file declares no profiles.") +
        "\nFix: add the profile, or point agent_profile at one that exists."
    );
  }
  return String(profile.agent);
}

/**
 * Merge file config with CLI args. CLI wins on every key; the file fills gaps.
 */
export function resolveHarnessSettings(
  fileConfig: Partial<HarnessSettings> | null,
  cliArgs: Partial<HarnessSettings>
): HarnessSettings {
  const file = fileConfig || {};
  return {
    agent: cliArgs.agent || file.agent || "",
    // The profile goes with the agent it named: a command given as is has none.
    agentProfile: cliArgs.agent ? cliArgs.agentProfile || "" : file.agentProfile || "",
    testCmd: cliArgs.testCmd || file.testCmd || "",
    archCmd: cliArgs.archCmd || file.archCmd || "",
    bddCmd: file.bddCmd || "",
    archSarif: file.archSarif || "",
    setupCmd: cliArgs.setupCmd || file.setupCmd || "",
    maxAttempts: cliArgs.maxAttempts || file.maxAttempts || 3,
    concurrency: cliArgs.concurrency || file.concurrency || 1,
    promptPrefix: cliArgs.promptPrefix || file.promptPrefix || "",
    push: cliArgs.push || file.push || false,
    remote: cliArgs.remote || file.remote || "origin",
    prCmd: cliArgs.prCmd || file.prCmd || "",
    // Roles come from the file only: a ladder is a team decision that belongs
    // in the repository, not a flag somebody types differently each run.
    attemptProfiles: file.attemptProfiles || [],
    reviewProfile: file.reviewProfile || "",
    // From the file only, like the ladder: how the work is split and what it
    // may cost are the team's decisions, not a flag typed to get past them.
    lanes: file.lanes || [],
    maxCostUsd: file.maxCostUsd || 0,
    // From the file only, like max_cost_usd: limits are the team's (REQ-584, REQ-585, REQ-587).
    maxRunCostUsd: file.maxRunCostUsd || 0,
    maxTokens: file.maxTokens || 0,
    requireKnownCost: file.requireKnownCost === true,
    timeouts: file.timeouts || {},
    ...(file.agentEnv ? { agentEnv: file.agentEnv } : {}),
    ...(file.sandbox ? { sandbox: file.sandbox } : {}),
    dependencyCache: file.dependencyCache === true,
    // From the file only, like the role ladder: which agent is allowed to
    // attack the work is a repository decision, not a flag typed per run.
    adversaryProfile: file.adversaryProfile || "",
    // ADR-0040: the quality checks are a team decision, from the file only.
    quality: file.quality,
    // From the file only. Whether an agent is shown examples is a property of
    // the project, not of the run somebody is starting.
    promptPrecedents: file.promptPrecedents === true,
    // REQ-870: from the file only, like prompt_precedents.
    ...(file.promptProfile ? { promptProfile: file.promptProfile } : {}),
    profileAgents: file.profileAgents || {},
    // From the file only, for the same reason as the role ladder: a flag that
    // widens what the agent may edit is a flag somebody types to go green.
    protectedPaths: file.protectedPaths || [],
    ...(file.protectedPathsExtra ? { protectedPathsExtra: file.protectedPathsExtra } : {}),
    allowPaths: file.allowPaths || [],
    messageReport: file.messageReport || "",
    // From the file only: it raises the bar, and a flag would be how to lower it.
    e2eDir: file.e2eDir || "",
    appUrl: file.appUrl || "",
    costPerRunHint: file.costPerRunHint || {},
    profileRules: file.profileRules || [],
  };
}

/**
 * `lanes:` (REQ-532, REQ-559). One value is accepted, `[tester, implementer]`: the
 * tester writes the tests first, so the implementer has something to make pass
 * and nothing it may weaken. Any other list is refused rather than guessed at.
 */
function readLanes(value: unknown): Array<"tester" | "implementer"> {
  const names = Array.isArray(value) ? value.map((v) => String(v).trim()) : [];
  if (names.length !== 2 || names[0] !== "tester" || names[1] !== "implementer") {
    throw new Error(
      `Invalid ${HARNESS_CONFIG_FILE}: lanes must be [tester, implementer].\n` +
        "Fix: write `lanes: [tester, implementer]`, or remove the key for one session per attempt."
    );
  }
  return ["tester", "implementer"];
}

/** A YAML value that must be a list of names. */
function asStringList(value: unknown, key: string): string[] {
  if (!Array.isArray(value)) {
    throw new Error(
      `${HARNESS_CONFIG_FILE}: ${key} must be a list of profile names.\n` +
        "Fix: write it as a YAML sequence, one profile per line."
    );
  }
  return value.map((v) => String(v));
}

/** Does this profile declare itself advisory? */
/**
 * `cost_per_run_hint` for every profile that declares one (C1).
 *
 * Optional and per profile, so a team can say "this ladder costs about this
 * much" without the harness pretending to measure tokens it cannot see. A
 * hint that is not a finite number is ignored rather than fatal — a wrong
 * estimate must not stop a run.
 *
 * Exported and independent of `harness.config.yaml`: the hints live in
 * `profiles.yaml`, and `harness report` needs them in projects that never wrote
 * a harness config at all. Reaching them through the config reader made the
 * estimate silently absent there.
 */
/**
 * The `match:` rules profiles declare, in file order (D1).
 *
 * Order is the priority — first match wins — so the file's order is preserved
 * rather than sorted. A profile with no `match:` is not a rule and does not
 * appear here: it is selected by name through `agent_profile`, and treating an
 * absent `match:` as "matches everything" would make the first profile in the
 * file swallow every requirement the moment somebody adds a rule to another.
 */
export function readProfileRules(
  projectDir: string
): Array<{ name: string; match: Record<string, string> }> {
  const profilesPath = path.join(projectDir, ".harness", "profiles.yaml");
  if (!fs.existsSync(profilesPath)) return [];
  let doc: YamlDocument;
  try {
    doc = parseYamlLite(fs.readFileSync(profilesPath, "utf8")) || {};
  } catch {
    return [];
  }

  const rules: Array<{ name: string; match: Record<string, string> }> = [];
  for (const [name, profile] of Object.entries((doc.profiles || {}) as HarnessProfiles)) {
    const match = profile && profile.match;
    if (!match || typeof match !== "object" || Array.isArray(match)) continue;
    const criteria: Record<string, string> = {};
    for (const [key, value] of Object.entries(match)) criteria[key] = String(value);
    if (Object.keys(criteria).length > 0) rules.push({ name, match: criteria });
  }
  return rules;
}

export function readCostHints(projectDir: string): Record<string, number> {
  const profilesPath = path.join(projectDir, ".harness", "profiles.yaml");
  if (!fs.existsSync(profilesPath)) return {};
  let doc: YamlDocument;
  try {
    doc = parseYamlLite(fs.readFileSync(profilesPath, "utf8")) || {};
  } catch {
    return {};
  }
  const hints: Record<string, number> = {};
  for (const [name, profile] of Object.entries((doc.profiles || {}) as HarnessProfiles)) {
    const value = Number(profile && profile.cost_per_run_hint);
    if (Number.isFinite(value) && value >= 0) hints[name] = value;
  }
  return hints;
}

/**
 * The prices per token each profile declares (REQ-509): a profile with both an
 * input and an output price; cache reads and writes cost the input price
 * unless it says otherwise. A price that is not a number of zero or more is
 * ignored, as a hint is: a wrong price must not stop a report.
 */
export function readTokenPrices(projectDir: string): Record<string, TokenPrices> {
  const profilesPath = path.join(projectDir, ".harness", "profiles.yaml");
  if (!fs.existsSync(profilesPath)) return {};
  let doc: YamlDocument;
  try {
    doc = parseYamlLite(fs.readFileSync(profilesPath, "utf8")) || {};
  } catch {
    return {};
  }
  const price = (v: unknown) => {
    const n = v === undefined || v === null || v === "" ? NaN : Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const out: Record<string, TokenPrices> = {};
  for (const [name, profile] of Object.entries((doc.profiles || {}) as HarnessProfiles)) {
    if (!profile) continue;
    const input = price(profile.price_per_input_token);
    const output = price(profile.price_per_output_token);
    if (input === null || output === null) continue;
    out[name] = {
      input,
      output,
      cacheRead: price(profile.price_per_cache_read_token) ?? input,
      cacheWrite: price(profile.price_per_cache_write_token) ?? input,
    };
  }
  return out;
}

function isAdvisoryProfile(projectDir: string, profileName: string): boolean {
  const profilesPath = path.join(projectDir, ".harness", "profiles.yaml");
  const doc = parseYamlLite(fs.readFileSync(profilesPath, "utf8")) || {};
  const profile = ((doc.profiles || {}) as HarnessProfiles)[profileName];
  return Boolean(profile && profile.advisory === true);
}

/**
 * Set a command the gate reads, `test_cmd` or `arch_cmd`, in harness.config.yaml,
 * creating the file when there is none (#68). `check` and `done` read it from
 * here. Every other line is kept: the first line for the key (or the commented
 * one `harness init` leaves when it detects nothing) is replaced, otherwise the
 * key is appended.
 */
export function writeHarnessCommand(
  projectDir: string,
  key: "test_cmd" | "arch_cmd" | "bdd_cmd" | "agent",
  value: string
): string {
  const filePath = path.join(projectDir, HARNESS_CONFIG_FILE);
  const quoted = /["\\]/.test(value) ? `'${value.replace(/'/g, "''")}'` : `"${value}"`;
  const line = `${key}: ${quoted}`;
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `harness_version: 1\n${line}\n`, "utf8");
    return filePath;
  }
  const lines = fs.readFileSync(filePath, "utf8").split("\n");
  const at = lines.findIndex((l) => new RegExp(`^#?\\s*${key}:`).test(l));
  if (at >= 0) lines[at] = line;
  else {
    if (lines[lines.length - 1] === "") lines.pop();
    lines.push(line, "");
  }
  fs.writeFileSync(filePath, lines.join("\n"), "utf8");
  return filePath;
}

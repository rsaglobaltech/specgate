/**
 * A requirement's scenarios run through the project's `bdd_cmd`
 * (gate-runs-scenarios REQ-733, REQ-734): by the requirement's own tag, as
 * `apply` runs them, and — only when that fails — one scenario at a time, to
 * say which. Whoever gates a requirement runs them here: the harness gate and
 * `specgate check`, besides `apply`.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { readHarnessConfig } from "../../packages/core/src/infrastructure/HarnessConfigFile";
import { readGatePolicy } from "./gate-policy";
import { forShell } from "./shell-command";
import { projectHasGherkinRunner } from "./gherkin-runner";
import { placed, type CommandPlace } from "./command-place";
import { scenariosOf } from "../cli/commands/spec/ScenariosCommand";
import { liveSpawn } from "./live";

/** The project's gate requires executable scenarios (REQ-661). */
export const scenariosRequired = (projectDir: string): boolean =>
  readGatePolicy(projectDir).bdd === "required";

/** The command that runs the feature files, or "" when the project has none. */
export const scenarioCommand = (projectDir: string): string =>
  (readHarnessConfig(projectDir)?.bddCmd || "").trim();

/** Whether a scenario ran: it did, none did, or neither the command nor its output says. */
export type ScenarioRunKind = "ran" | "none" | "unknown";

const NONE_RAN =
  /(^|\s)0 scenarios?\b|\bNo tests found\b|\bno tests (?:to run|were executed)\b|\bNo scenarios\b/i;
const SOME_RAN =
  /\b[1-9]\d* scenarios? \(|\b[1-9]\d* (?:passed|failed|flaky)\b|\bTests run: [1-9]/i;
/** Tools that run feature files only through a Gherkin runner the project depends on. */
const NEEDS_RUNNER =
  /(^|[\s;&|/"'])(?:mvnw?|mvnd|gradlew?|playwright|bddgen|cucumber(?:-js)?|behave|pytest)(?:\.cmd|\.bat)?(?=$|[\s;&|"'])/;

/**
 * honest-delivery REQ-979: did a scenario run? Five deliveries of the exam were
 * proved by a Maven run that ignored the scenario tags: its exit code says the
 * project's tests pass, not that a scenario did.
 */
export function scenarioRunKind(run: {
  command: string;
  output: string;
  exitCode: number;
  /** The project depends on a Gherkin runner. */
  runner: boolean;
}): ScenarioRunKind {
  const known = NEEDS_RUNNER.test(run.command);
  if (known && !run.runner) return "none";
  // eslint-disable-next-line no-control-regex
  const output = run.output.replace(/\u001b\[[0-9;]*m/g, "");
  // Counts first: a build with several modules prints a zero for those without scenarios.
  if (SOME_RAN.test(output)) return "ran";
  if (NONE_RAN.test(output) || /\bTests run: 0\b/.test(output)) return "none";
  if (!known) return "unknown";
  // A runner that passes quietly (`mvn -q`) ran them; one that fails before any count started none.
  return run.exitCode === 0 ? "ran" : "none";
}

/** tests-run-once REQ-990: `command` needs a Gherkin runner the project does not depend on — known without running it. */
export const runnerMissing = (projectDir: string, command: string): boolean =>
  NEEDS_RUNNER.test(command) && !projectHasGherkinRunner(projectDir);

/** The same, asked of a project's run. */
export const ranScenarios = (
  projectDir: string,
  run: { command: string; output: string; exitCode: number }
): ScenarioRunKind => scenarioRunKind({ ...run, runner: projectHasGherkinRunner(projectDir) });

export interface ScenarioVerdict {
  ok: boolean;
  /** The command that ran for the requirement's tag. */
  command: string;
  ms: number;
  /** What the runner printed, its last lines. */
  output: string;
  /** The scenarios that did not end well; empty when the run by the requirement's tag passed, or when none could be told apart. */
  failed: string[];
}

const withTag = (bddCmd: string, tag: string) =>
  bddCmd.includes("{tags}") ? bddCmd.split("{tags}").join(tag) : `${bddCmd} ${tag}`;

export function runRequirementScenarios(
  projectDir: string,
  requirement: string,
  bddCmd = scenarioCommand(projectDir),
  /** REQ-975: the sandbox the harness runs them in; absent, this machine. */
  place?: CommandPlace | null
): ScenarioVerdict {
  const command = withTag(bddCmd, `@${requirement}`);
  const started = Date.now();
  const run = liveSpawn(
    forShell(placed(command, place)),
    null,
    {
      cwd: projectDir,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
    { label: "Scenarios" }
  );
  const output = `${run.stdout || ""}${run.stderr || ""}`.trim().split("\n").slice(-40).join("\n");
  if (run.status === 0) return { ok: true, command, ms: Date.now() - started, output, failed: [] };
  const failed: string[] = [];
  for (const s of scenariosOf(projectDir, requirement)) {
    const one = liveSpawn(
      forShell(placed(withTag(bddCmd, `@${s.id}`), place)),
      null,
      {
        cwd: projectDir,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
      },
      { label: "Scenarios" }
    );
    if (one.status !== 0) failed.push(s.id);
  }
  return { ok: false, command, ms: Date.now() - started, output, failed };
}

/**
 * The requirements that have a scenario in a feature file, read in one pass
 * over `features/` — `status` asks this for every delivered requirement, and a
 * walk per requirement made it grow with the square of the project (REQ-517).
 */
export function requirementsWithScenarios(projectDir: string): Set<string> {
  const out = new Set<string>();
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith(".feature")) {
        const text = fs.readFileSync(full, "utf8");
        if (!/@SCN-[\w-]+/.test(text)) continue;
        for (const m of text.matchAll(/@(REQ-\d+)\b/g)) out.add(m[1]!);
      }
    }
  };
  walk(path.join(projectDir, "features"));
  return out;
}

/**
 * faster-delivery REQ-968: the scenarios of every delivered requirement in one
 * run — their tags joined by `or`, the expression Cucumber's runners read —
 * when the command takes `{tags}`. A pass speaks for all of them; a failure,
 * or a command without `{tags}`, falls back to one run per requirement, which
 * says which. Null when they cannot be run together.
 */
export function runScenariosTogether(
  projectDir: string,
  requirements: readonly string[],
  bddCmd = scenarioCommand(projectDir)
): { ok: boolean; command: string; output: string } | null {
  if (requirements.length < 2 || !bddCmd.includes("{tags}")) return null;
  const command = withTag(bddCmd, requirements.map((r) => `@${r}`).join(" or "));
  const run = liveSpawn(
    forShell(command),
    null,
    {
      cwd: projectDir,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
    { label: "Scenarios" }
  );
  return { ok: run.status === 0, command, output: `${run.stdout || ""}${run.stderr || ""}` };
}

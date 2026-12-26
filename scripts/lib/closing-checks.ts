/**
 * What runs before a change is closed (affected-by-default REQ-996): the whole
 * suite, the scenarios of what is delivered, and the checks kept for CI.
 *
 * A delivery may run only its requirement's own tests, so a failure in what it
 * shares with others can be there and nobody have seen it. Each run is kept
 * like the ones of `check` and is not repeated on the same code.
 */

import * as path from "node:path";
import { gateTestCommand } from "../../packages/core/src/domain/DoneVerification";
import type { HarnessSettings } from "../../packages/core/src/domain/HarnessConfig";
import { checksFor } from "../../packages/core/src/domain/QualityChecks";
import { readHarnessConfig } from "../../packages/core/src/infrastructure/HarnessConfigFile";
import { projectFiles } from "./affected";
import { type Diagnostic, error, warning } from "./diagnostics";
import { levelOf, readGatePolicy } from "./gate-policy";
import { liveSpawn } from "./live";
import { gateContext, runStages } from "./quality-run";
import {
  runRequirementScenarios,
  runScenariosTogether,
  scenarioCommand,
  scenariosRequired,
} from "./scenario-runs";
import { deliveredWithFeature } from "../cli/commands/spec/StatusCommand";
import { forShell } from "./shell-command";
import { stackFileCommand } from "./stack-detect";
import { SCENARIO_CACHE_FILE, recordSuite, suiteFingerprint, suitePassed } from "./test-cache";
import * as fs from "node:fs";

/** The CI checks' last pass, kept like the suite's. */
const CI_CHECKS_CACHE_FILE = "ci-checks-cache.json";
const MAX_OUTPUT = 64 * 1024 * 1024;

export interface ClosingChecks {
  errors: Diagnostic[];
  warnings: Diagnostic[];
  /** What the one that failed printed. */
  output: string;
}

/** Run everything changes owe before they close, once for all, up to the first failure. */
export function closingChecks(projectDir: string, changeIds: readonly string[]): ClosingChecks {
  const changeId = changeIds.join(" ");
  const open =
    changeIds.length === 1
      ? `Change '${changeId}' stays open`
      : `Changes ${changeIds.map((id) => `'${id}'`).join(", ")} stay open`;
  const harness: Partial<HarnessSettings> = readHarnessConfig(projectDir) || {};
  const files = projectFiles(projectDir);
  const warnings: Diagnostic[] = [];
  const refused = (what: string, output: string): ClosingChecks => ({
    errors: [
      error(
        "archive_suite_failed",
        `${open}: ${what}. Every test, scenario and CI check passes before a change is closed.`,
        {
          target: changeId,
          fix: `Repair the code, not the test, and run \`specgate archive ${changeId}\` again: what passed does not run twice.`,
        }
      ),
    ],
    warnings,
    output: output.trim(),
  });
  /** Run it unless it passed on this very code; keep how it ended. */
  const once = (key: string, file: string | undefined, run: () => boolean): boolean => {
    const print = files ? suiteFingerprint(projectDir, key, files) : null;
    if (print && suitePassed(projectDir, print, file)) return true;
    const ok = run();
    if (print) recordSuite(projectDir, print, ok, file);
    return ok;
  };

  const suite = gateTestCommand(
    (harness.testCmd || stackFileCommand(projectDir, "test") || "").trim()
  );
  let output = "";
  if (suite) {
    const passed = once(suite, undefined, () => {
      const run = liveSpawn(
        forShell(suite),
        null,
        { cwd: projectDir, encoding: "utf8", maxBuffer: MAX_OUTPUT },
        { label: `Tests           ${suite}` }
      );
      output = `${run.stdout || ""}${run.stderr || ""}`;
      return run.status === 0;
    });
    if (!passed) return refused(`the whole suite fails (\`${suite}\`)`, output);
  }

  const scenarios = scenariosRequired(projectDir) ? scenarioCommand(projectDir) : "";
  const delivered = scenarios ? deliveredWithFeature(projectDir) : [];
  if (delivered.length > 0) {
    let broken: string[] = [];
    const passed = once(
      `scenarios ${scenarios} ${delivered.join(",")}`,
      SCENARIO_CACHE_FILE,
      () => {
        if (runScenariosTogether(projectDir, delivered, scenarios)?.ok) return true;
        const failed = delivered
          .map((id) => ({ id, ...runRequirementScenarios(projectDir, id, scenarios) }))
          .filter((v) => !v.ok);
        broken = failed.map((v) => v.id);
        output = failed.map((v) => v.output).join("\n\n");
        return failed.length === 0;
      }
    );
    if (!passed)
      return refused(`the scenarios of ${broken.join(", ")} fail (\`${scenarios}\`)`, output);
  }

  const level = levelOf(readGatePolicy(projectDir), "quality");
  const checks = harness.quality && level !== "off" ? checksFor(harness.quality, ["ci"]) : [];
  if (harness.quality && checks.length > 0) {
    // A project with no base branch has nothing to compare: its checks run on
    // what is there, and only CI demands a base (REQ-911).
    const { baseKnown: _known, ...ctx } = gateContext(projectDir);
    let failed: string[] = [];
    const quality = harness.quality;
    const passed = once(
      `ci-checks ${ctx.base} ${JSON.stringify(checks)}`,
      CI_CHECKS_CACHE_FILE,
      () => {
        const outcomes = runStages(projectDir, quality, ["ci"], ctx).filter((o) => o.gate);
        const notRun = outcomes.filter((o) => o.skipped);
        if (notRun.length > 0)
          warnings.push(
            warning(
              "archive_check_not_run",
              `Not run here: ${notRun.map((o) => `${o.name} — ${o.skipped}`).join("; ")}`,
              { target: changeId, fix: "CI runs them: `specgate check --ci`." }
            )
          );
        const red = outcomes.filter((o) => !o.skipped && !o.ok);
        failed = red.map((o) => o.name);
        output = red.map((o) => `${o.name}: ${o.output}`).join("\n\n");
        return notRun.length === 0 && red.length === 0;
      }
    );
    if (!passed && failed.length > 0) {
      const what = `the CI ${failed.length === 1 ? "check" : "checks"} ${failed.join(", ")} fail${failed.length === 1 ? "s" : ""}`;
      if (level === "error") return refused(what, output);
      warnings.push(
        warning("gate_rule_reported", `${what} — reported, not failed: quality is ${level}.`, {
          target: changeId,
        })
      );
    }
  }

  warnings.push(...endToEndNotRun(projectDir, harness, files));
  return { errors: [], warnings, output: "" };
}

const RUNNERS = [
  {
    name: "Playwright",
    config: "playwright.config",
    runs: ["playwright", "bddgen"],
    run: "npx playwright test",
  },
  { name: "Cypress", config: "cypress.config", runs: ["cypress"], run: "npx cypress run" },
];

/** `e2e_not_run`: an end-to-end runner is configured and no command of the project runs it. */
function endToEndNotRun(
  projectDir: string,
  harness: Partial<HarnessSettings>,
  files: ReadonlySet<string> | null
): Diagnostic[] {
  const known = [...(files ?? fs.readdirSync(projectDir))];
  const commands = commandsOf(projectDir, harness, known);
  return RUNNERS.flatMap(({ name, config, runs, run }) => {
    const file = known.find(
      (f) =>
        /^\.[cm]?[jt]s$/.test(path.posix.basename(f).slice(config.length)) &&
        path.posix.basename(f).startsWith(config)
    );
    if (!file || runs.some((r) => commands.includes(r))) return [];
    return [
      warning(
        "e2e_not_run",
        `${file} configures ${name}, and none of the project's commands runs it: its tests were not run.`,
        {
          target: file,
          fix: `Add them under \`checks:\` in harness.config.yaml: \`- name: e2e\`, \`run: ${run}\`, \`when: ci\`.`,
        }
      ),
    ];
  });
}

/** Every command the project runs as text, with the package scripts they call. */
function commandsOf(
  projectDir: string,
  harness: Partial<HarnessSettings>,
  files: readonly string[]
): string {
  let text = [
    harness.testCmd || stackFileCommand(projectDir, "test"),
    harness.testCmdAffected,
    harness.bddCmd,
    ...(harness.quality?.checks ?? []).map((c) => c.run),
  ]
    .filter(Boolean)
    .join("\n");
  const scripts: [string, string][] = [];
  for (const f of files.filter((x) => path.posix.basename(x) === "package.json")) {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, f), "utf8"));
      for (const [k, v] of Object.entries(pkg.scripts ?? {})) scripts.push([k, String(v)]);
    } catch {
      /* not a manifest: it names no script */
    }
  }
  // A script may call another: until a pass adds none.
  const added = new Set<number>();
  for (let more = true; more;) {
    more = false;
    const words = new Set(text.split(/[\s"'`;&|()]+/));
    scripts.forEach(([name, body], i) => {
      if (added.has(i) || !words.has(name)) return;
      added.add(i);
      text += `\n${body}`;
      more = true;
    });
  }
  return text;
}

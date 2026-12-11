#!/usr/bin/env node

/**
 * `specgate harness gate <REQ>` — agent-runs-gate REQ-861 (#585).
 *
 * The gate `harness run` runs after an attempt, run by the agent itself in its
 * worktree before it stops. Same settings, same stages; the checks that start
 * another agent are left to the harness. It marks nothing, commits nothing,
 * and leaves the worktree as it found it: the one file the gate writes, the
 * derived traceability matrix, is put back.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { resolveProjectDir } from "../lib/project-root";
import { agentIo, wantsJson, EXIT } from "../lib/agent";
import { error } from "../lib/diagnostics";
import * as ui from "../lib/ui";
import {
  readHarnessConfig,
  resolveHarnessSettings,
} from "../../packages/core/src/infrastructure/HarnessConfigFile";
import { stackFileCommand } from "../lib/stack-detect";
import { parseArgs } from "./run/cli";
import { runPlan } from "./run/prepare";
import { runGate, type GateResult } from "./run/gate";
import type { HarnessRequirement } from "./run/shared";

const MATRIX = path.join("docs", "specs", "traceability.md");
const LEFT_TO_HARNESS =
  "the harness runs it after the attempt: it starts another agent, and this check does not";

function usage(): void {
  process.stdout.write(
    "Usage:\n" +
      "  specgate harness gate <REQ-id> [--project-dir <path>] [--json]\n\n" +
      "Runs the gate `harness run` runs after an attempt on this requirement, in this\n" +
      "worktree, with the same settings: validation, the test command, the scenarios,\n" +
      "the quality checks. The checks that start another agent (builtin:review,\n" +
      "builtin:adversary) are skipped: the harness runs them after the attempt.\n\n" +
      "It changes nothing: no requirement marked, no commit, no file left changed.\n" +
      "Exit 0 when the gate is green, 1 when it is red.\n"
  );
}

/** The matrix as it was, put back after the gate: its refresh is the gate's one write. */
function keepMatrix(dir: string): () => void {
  const file = path.join(dir, MATRIX);
  const had = fs.existsSync(file) ? fs.readFileSync(file) : null;
  return () => {
    if (had === null) fs.rmSync(file, { force: true });
    else if (!fs.existsSync(file) || !fs.readFileSync(file).equals(had))
      fs.writeFileSync(file, had);
  };
}

function requirementOf(dir: string, id: string): Partial<HarnessRequirement> {
  try {
    const found = (runPlan(dir).requirements || []).find((r) => r.requirement === id);
    if (found) return found;
  } catch {
    // A plan that cannot be read leaves the gate the id alone; validation says why.
  }
  return { requirement: id };
}

export function main(argv: string[]): void {
  if (argv.includes("--help") || argv.includes("-h")) {
    usage();
    process.exit(EXIT.OK);
  }
  const io = agentIo(wantsJson(argv));
  const shape = { gate: null };
  let projectDir = ".";
  let id = "";
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--project-dir" && argv[i + 1]) projectDir = argv[++i];
    else if (a === "--json") continue;
    else if (a === "--format") i += 1;
    else if (/^REQ-\d+$/.test(a) && !id) id = a;
    else {
      io.usage(shape, [
        error("usage", `Unknown argument: ${a}`, { fix: "specgate harness gate --help" }),
      ]);
    }
  }
  if (!id) {
    io.usage(shape, [
      error("missing_argument", "Say which requirement to check.", {
        fix: "specgate harness gate REQ-007",
      }),
    ]);
  }
  const dir = resolveProjectDir(projectDir);
  const defaults = parseArgs([]);
  const settings = resolveHarnessSettings(readHarnessConfig(dir), {});
  if (!settings.testCmd) settings.testCmd = stackFileCommand(dir, "test");

  const restore = keepMatrix(dir);
  let result: GateResult;
  try {
    result = runGate(dir, settings.testCmd, defaults.timeout * 1000, requirementOf(dir, id), {
      ...settings,
      agentChecks: false,
    });
  } finally {
    restore();
  }
  const checks = (result.checks || []).map((c) => ({
    name: c.name,
    ok: c.ok,
    ...(c.skipped
      ? {
          skipped: /an agent check runs inside the harness/.test(c.skipped)
            ? LEFT_TO_HARNESS
            : c.skipped,
        }
      : {}),
  }));
  const gate = {
    requirement: id,
    ok: result.ok,
    stage: result.stage,
    output: result.output,
    hint: result.hint || "",
    ...(result.couldNotRun ? { couldNotRun: result.couldNotRun } : {}),
    checks,
  };
  const status = result.ok
    ? []
    : [
        error("gate_red", `The gate is red for ${id} at ${result.stage}.`, {
          fix: result.hint || "Fix what the output names, then run this again.",
        }),
      ];
  io.emitAndGate({ gate, status }, () => {
    process.stdout.write(ui.header("harness gate", id));
    if (result.ok) {
      process.stdout.write(`\n  ✔  The gate is green for ${id}.\n`);
    } else {
      process.stdout.write(`\n  ✖  Red at: ${result.stage}\n\n${String(result.output).trim()}\n`);
      if (result.hint) process.stdout.write(`\n  ${result.hint}\n`);
    }
    for (const c of checks.filter((c) => c.skipped)) {
      process.stdout.write(`\n  ·  ${c.name} not run: ${c.skipped}\n`);
    }
    if (!result.ok) process.exit(EXIT.FAILURE);
  });
}

if (require.main === module) main(process.argv.slice(2));

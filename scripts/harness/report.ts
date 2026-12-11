#!/usr/bin/env node

/**
 * `specgate harness report` — what the harness has actually cost.
 *
 * Two numbers decide whether agent roles, retries and parallelism are worth
 * paying for, and neither was measurable before the run ledger existed:
 *
 *   **cost per delivered requirement** — wall-clock, because an agent is any
 *   shell command and only the agent knows what it spent in tokens; and
 *   **first-attempt success rate** — the one that says whether a retry ladder
 *   is buying anything or just spending three times as much on the same
 *   mistake.
 *
 * Reads `.harness/runs/*.json`, which `harness run` writes. No network, no
 * git, no agent: this command only ever reads.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { packageUse } from "../lib/role-packages";

import { resolveProjectDir } from "../lib/project-root";
import { agentIo, wantsJson, EXIT } from "../lib/agent";
import { error } from "../lib/diagnostics";
import { RUNS_DIR } from "./run";
import {
  readCostHints,
  readTokenPrices,
} from "../../packages/core/src/infrastructure/HarnessConfigFile";
import type { TokenPrices } from "../../packages/core/src/domain/RunBudget";
import { capabilityNames, requirementCapabilities, unknownCapability } from "../lib/capabilities";
import {
  GAPS,
  type Gap,
  type GapInput,
  type GapSummary,
} from "../../packages/core/src/domain/HarnessGaps";
import { appendGapMark, intentEvidence, readGapMarks } from "./gap-evidence";
import { liveMatrix } from "../lib/live-detail";
import {
  FalseFailureMark,
  HarnessReportSummary,
  RunFile,
  STAGE_LABELS,
  parseFalseFailures,
  sparkline,
  summariseRuns,
} from "../../packages/core/src/domain/HarnessReport";

export { HarnessReportSummary } from "../../packages/core/src/domain/HarnessReport";

/**
 * Where a person's "the gate was wrong about this one" is kept.
 *
 * Append-only, one JSON object per line, because that is what survives a
 * process dying mid-write — the same reason the run ledger is one file per run.
 */
export const FALSE_FAILURES_FILE = ".harness/false-failures.jsonl";

import { c } from "../lib/ui";
import * as ui from "../lib/ui";

/** Parsed command-line options for this command. */
export interface HarnessReportOptions {
  projectDir: string;
  json: boolean;
  last: number | null;
  /** `--mark-false-failure REQ-NNN`: record that the gate was wrong about it. */
  markFalseFailure: string | null;
  /** `--classify REQ-NNN --gap …`: which gap a requirement fell into (REQ-300). */
  classify: string | null;
  gap: Gap | null;
  reason: string;
  /** `--capability <name>`: only that capability's requirements (REQ-502). */
  capability: string | null;
}

function usage(): void {
  process.stdout.write(
    `\n  ${c.bold}📈 harness report${c.reset}  ${c.dim}— what the harness has cost${c.reset}\n\n` +
      `  ${c.bold}USAGE${c.reset}\n` +
      `    specgate harness report [--project-dir <path>] [--last <n>] [--capability <name>] [--json]\n\n` +
      `  ${c.bold}OPTIONS${c.reset}\n` +
      `    --last <n>            Only the n most recent runs.\n` +
      `    --capability <name>   Only the requirements of that capability.\n` +
      `    --json                Machine-readable summary.\n` +
      `    --mark-false-failure <REQ-NNN> --reason "..."\n` +
      `                          Record that the gate rejected good work. Nothing the\n` +
      `                          harness stores can tell a real failure from a false\n` +
      `                          one — only a person can, so the ratio stays unknown\n` +
      `                          until somebody marks one.\n` +
      `    --classify <REQ-NNN> --gap spec-impl|intent-spec --reason "..."\n` +
      `                          Say which gap a requirement fell into: the spec was\n` +
      `                          clear and the code diverged (spec-impl), or the spec\n` +
      `                          missed part of the use case (intent-spec).\n\n`
  );
}

export function parseArgs(argv: string[]): HarnessReportOptions {
  const opts: HarnessReportOptions = {
    projectDir: ".",
    json: wantsJson(argv),
    last: null,
    markFalseFailure: null,
    classify: null,
    gap: null,
    reason: "",
    capability: null,
  };
  let gapWord = "";
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--project-dir" && argv[i + 1]) opts.projectDir = argv[++i];
    else if (a === "--last" && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1) throw new Error("--last must be a positive integer");
      opts.last = n;
    } else if (a === "--mark-false-failure" && argv[i + 1]) {
      const req = argv[++i];
      if (!/^REQ-\d+$/.test(req)) {
        throw new Error(`--mark-false-failure expects REQ-NNN, got: ${req}`);
      }
      opts.markFalseFailure = req;
    } else if (a === "--classify" && argv[i + 1]) {
      const req = argv[++i];
      if (!/^REQ-\d+$/.test(req)) throw new Error(`--classify expects REQ-NNN, got: ${req}`);
      opts.classify = req;
    } else if (a === "--gap" && argv[i + 1]) {
      gapWord = argv[++i];
    } else if (a === "--capability") {
      const name = argv[++i];
      if (!name || name.startsWith("-")) throw new Error("--capability needs a capability name");
      opts.capability = name;
    } else if (a === "--reason" && argv[i + 1]) {
      opts.reason = argv[++i];
    } else if (a === "--json" || a === "--format") {
      if (a === "--format") i += 1;
    } else if (a === "--help" || a === "-h") {
      usage();
      process.exit(0);
    } else if (a.startsWith("-")) {
      throw new Error(`Unknown flag: ${a}`);
    }
  }
  // A mark without a reason is a number nobody can audit later. The whole point
  // of this metric is that a person looked; the reason is what they saw.
  if (opts.markFalseFailure && !opts.reason.trim()) {
    throw new Error('--mark-false-failure needs --reason "why the gate was wrong"');
  }
  // REQ-300: a classification is a person's judgement; the reason is what they saw.
  if (opts.classify || gapWord) {
    if (!opts.classify) throw new Error("--gap needs --classify REQ-NNN");
    if (!(GAPS as readonly string[]).includes(gapWord)) {
      throw new Error(`--gap is spec-impl or intent-spec, got: ${gapWord || "nothing"}`);
    }
    opts.gap = gapWord as Gap;
    if (!opts.reason.trim()) {
      throw new Error('--classify needs --reason "what was missed, and where"');
    }
  }
  return opts;
}

/** Read the ledger, newest first, skipping anything that is not a run record. */
export function readRuns(projectDir: string, last: number | null): RunFile[] {
  const dir = path.join(projectDir, RUNS_DIR);
  if (!fs.existsSync(dir)) return [];

  const runs: RunFile[] = [];
  for (const name of fs.readdirSync(dir).sort().reverse()) {
    if (!name.endsWith(".json")) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
      if (parsed && Array.isArray(parsed.results)) runs.push(parsed);
    } catch {
      // A half-written record is not worth failing a read-only report over.
    }
    if (last !== null && runs.length >= last) break;
  }
  return runs;
}

/**
 * The aggregation itself lives in `core/domain/HarnessReport`: it is arithmetic
 * over records, and keeping it out of here is what lets it be tested without
 * writing a ledger to disk. This wrapper is kept because the run tests import
 * it by name.
 */
/** The marks a person has left, or none. */
export function readFalseFailures(projectDir: string): FalseFailureMark[] {
  const file = path.join(projectDir, ...FALSE_FAILURES_FILE.split("/"));
  if (!fs.existsSync(file)) return [];
  try {
    return parseFalseFailures(fs.readFileSync(file, "utf8"));
  } catch {
    return [];
  }
}

/** Append one mark. Append-only, so a killed process loses at most its own line. */
export function appendFalseFailure(projectDir: string, mark: FalseFailureMark): void {
  const file = path.join(projectDir, ...FALSE_FAILURES_FILE.split("/"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(mark)}\n`, "utf8");
}

/**
 * The runs with only the results of the requirements `keep` accepts; a run
 * left with none is dropped, so it counts in no total (REQ-502).
 */
export function onlyCapability(runs: RunFile[], keep: (req: string) => boolean): RunFile[] {
  return runs
    .map((run) => {
      const { running, ...rest } = run;
      return {
        ...rest,
        results: (run.results ?? []).filter((r) => keep(r.requirement)),
        ...(running && keep(running.requirement) ? { running } : {}),
      };
    })
    .filter((run) => run.results.length > 0 || run.running);
}

export function summarise(
  runs: RunFile[],
  falseFailures: FalseFailureMark[] = [],
  costPerRunHint: Record<string, number> = {},
  gapInput: GapInput = {},
  prices: Record<string, TokenPrices> = {}
): HarnessReportSummary {
  return summariseRuns(runs, falseFailures, costPerRunHint, gapInput, prices);
}

/**
 * What the project says about the gaps: a person's classifications, what
 * changed after review, and each requirement's module (REQ-301, REQ-302).
 */
export function gapInputFor(projectDir: string): GapInput {
  const moduleOf: Record<string, string> = {};
  try {
    for (const r of liveMatrix(projectDir)) if (r.group) moduleOf[r.requirement] = r.group;
  } catch {
    /* a project with no matrix yet: every requirement reads as "spec" */
  }
  return { marks: readGapMarks(projectDir), evidence: intentEvidence(projectDir), moduleOf };
}

function renderGaps(g: GapSummary): string {
  if (g.requirements === 0) return "";
  const share = (n: { count: number; rate: number | null }) =>
    `${String(n.count).padStart(3)}  ${c.dim}${n.rate === null ? "—" : `${Math.round(n.rate * 100)}%`} of ${g.requirements}${c.reset}`;
  const lines = [
    "\n" + ui.section("Where the gap was"),
    `    ${"spec → implementation".padEnd(26)}${share(g.specImpl)}` +
      (g.strengthen.specImpl ? `  ${c.dim}strengthen: ${g.strengthen.specImpl}${c.reset}` : "") +
      "\n",
    `    ${"intent → spec".padEnd(26)}${share(g.intentSpec)}` +
      (g.strengthen.intentSpec
        ? `  ${c.dim}strengthen: the questions of ${g.strengthen.intentSpec}${c.reset}`
        : "") +
      "\n",
  ];
  if (g.byModule.length > 1) {
    for (const m of g.byModule) {
      lines.push(
        `      ${c.dim}${m.module.padEnd(24)}${m.specImpl} spec → impl · ${m.intentSpec} intent → spec of ${m.requirements}${c.reset}\n`
      );
    }
  }
  lines.push(
    `    ${c.dim}${g.marked} classified by a person, ${g.suggested} suggested — ` +
      `specgate harness report --classify REQ-NNN --gap spec-impl|intent-spec --reason "..."${c.reset}\n`
  );
  return lines.join("");
}

function human(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`;
}

function render(summary: HarnessReportSummary): void {
  const label = (text: string) => text.padEnd(26);
  const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);
  process.stdout.write(
    ui.header("harness report", `${summary.runs} run(s)`) +
      `  ${ui.progress(summary.passed, summary.requirementsAttempted, "requirements passed")}\n\n` +
      `    ${label("requirements attempted")}${summary.requirementsAttempted}\n` +
      `    ${c.ok}${label("passed")}${c.reset}${summary.passed}\n` +
      `    ${c.bad}${label("failed")}${c.reset}${summary.failed}\n` +
      `    ${c.warn}${label("blocked")}${c.reset}${summary.blocked}\n` +
      // REQ-269: a run stopped by hand is in the ledger too.
      (summary.stopped.length > 0
        ? `    ${c.warn}${label("stopped")}${c.reset}${summary.stopped.length}` +
          `  ${c.dim}${summary.stopped.join(", ")} — the run was stopped on it${c.reset}\n`
        : "") +
      "\n" +
      `    ${c.bold}${label("first attempt worked")}${c.reset}${pct(summary.firstAttemptRate)}` +
      `  ${c.dim}(${summary.firstAttemptPasses} of ${summary.passed} passes)${c.reset}\n` +
      `    ${c.bold}${label("cost per delivered REQ")}${c.reset}` +
      `${summary.msPerDelivered === null ? "—" : human(summary.msPerDelivered)}` +
      `  ${c.dim}wall-clock, failed attempts included${c.reset}\n`
  );

  if (summary.estimatedCost) {
    const { total, covered, uncovered } = summary.estimatedCost;
    process.stdout.write(
      `    ${label("estimated spend")}${total.toFixed(2)}` +
        `  ${c.dim}declared by profile, not measured` +
        (uncovered > 0 ? ` — ${uncovered} of ${covered + uncovered} attempts have no hint` : "") +
        `${c.reset}\n`
    );
  }

  if (summary.measuredCost) {
    const { total, covered, uncovered } = summary.measuredCost;
    process.stdout.write(
      // prompt-profiles REQ-873: what the tokens cost at API prices; a subscription does not pay it.
      `    ${label("API-equivalent cost")}${total.toFixed(4)}` +
        `  ${c.dim}tokens the agents reported × the profiles' prices, not a bill` +
        (uncovered > 0 ? ` — ${uncovered} of ${covered + uncovered} steps not measured` : "") +
        `${c.reset}\n`
    );
  }
  for (const p of summary.costByProfile.filter((x) => x.basis !== null)) {
    const cost = p.basis === "measured" ? p.measured : p.estimated;
    process.stdout.write(
      `    ${c.dim}${`  ${p.profile}`.padEnd(26)}${(cost ?? 0).toFixed(4)}  ${p.basis}, ${p.attempts} step(s)${c.reset}\n`
    );
  }

  if (summary.stages.length > 0) {
    // Where the gate rejects, which is the question C2 exists to answer. Read
    // from every attempt, not from each requirement's final result: one that
    // passed on attempt 3 still failed twice, and those two are the interesting
    // ones.
    process.stdout.write("\n" + ui.section("Where attempts ended"));
    for (const s of summary.stages) {
      const label = STAGE_LABELS[s.stage] || s.stage;
      const mark = s.stage === "pass" ? c.ok : c.warn;
      process.stdout.write(
        `    ${mark}${String(s.count).padStart(4)}${c.reset}  ${label} ${c.dim}[${s.stage}]${c.reset}\n`
      );
    }
  }

  if (summary.exhausted.length > 0) {
    process.stdout.write("\n" + ui.section("Spent every attempt, delivered nothing"));
    for (const r of summary.exhausted.slice(0, 5)) {
      process.stdout.write(
        `    ${c.yellow}${r.requirement.padEnd(10)}${c.reset} ${human(r.durationMs).padStart(8)}` +
          `  ${c.dim}${r.attempts} attempt(s)${c.reset}\n`
      );
    }
  }

  if (summary.timeline.length > 1) {
    const first = summary.timeline[0].startedAt.slice(0, 10);
    const last = summary.timeline[summary.timeline.length - 1].startedAt.slice(0, 10);
    process.stdout.write(
      "\n" +
        ui.section("Runs over time") +
        `    ${c.brand}${sparkline(summary.timeline)}${c.reset}` +
        `  ${c.dim}${first} → ${last}${c.reset}\n`
    );
  }

  if (summary.failed > 0) {
    process.stdout.write(
      `\n  ${c.bold}${label("failures that were real")}${c.reset}` +
        `${pct(summary.realFailureRate)}` +
        (summary.realFailureRate === null
          ? `  ${c.dim}nothing recorded can tell a real failure from a gate that was\n` +
            `${" ".repeat(30)}wrong — mark one: specgate harness report\n` +
            `${" ".repeat(30)}--mark-false-failure REQ-NNN --reason "..."${c.reset}\n`
          : `  ${c.dim}${summary.falseFailures} marked as the gate's fault${c.reset}\n`)
    );
  }

  // REQ-229: what the quality checks said about what was delivered.
  if (summary.quality.measured > 0) {
    const q = summary.quality;
    const pctOf = (v: number | null) => (v === null ? "—" : `${v}%`);
    process.stdout.write(
      "\n" +
        ui.section("Quality of what was delivered") +
        `    ${label("requirements measured")}${q.measured}\n` +
        `    ${label("diff coverage, mean")}${pctOf(q.coverage)}\n` +
        `    ${label("mutation score, mean")}${pctOf(q.mutation)}\n` +
        q.checks
          .map(
            (k) =>
              `    ${k.name.padEnd(26)}${k.ran} ran${k.skipped ? `  ${c.dim}${k.skipped} skipped${c.reset}` : ""}\n`
          )
          .join("")
    );
  }

  process.stdout.write(renderGaps(summary.gaps));

  if (summary.worst.length > 0) {
    process.stdout.write("\n" + ui.section("Slowest"));
    for (const r of summary.worst) {
      const mark = r.result === "pass" ? c.ok : c.warn;
      process.stdout.write(
        `    ${mark}${r.requirement.padEnd(10)}${c.reset} ${human(r.durationMs).padStart(8)}` +
          `  ${c.dim}${r.attempts} attempt(s), ${r.result}${c.reset}\n`
      );
    }
  }
  process.stdout.write("\n");
}

export function main(argv: string[]): void {
  let opts: HarnessReportOptions;
  const io = agentIo(wantsJson(argv));
  try {
    opts = parseArgs(argv);
  } catch (err) {
    io.usage({ report: null }, [
      error("usage", err instanceof Error ? err.message : String(err), {
        fix: "See `specgate harness report --help`.",
      }),
    ]);
    return;
  }

  let projectDir: string;
  try {
    projectDir = resolveProjectDir(opts.projectDir, { requireSentinel: true });
  } catch (err) {
    io.fail({ report: null }, [
      error("no_project", err instanceof Error ? err.message : String(err), {
        fix: "Run from inside a spec-driven project, or pass --project-dir.",
      }),
    ]);
    return;
  }

  if (opts.markFalseFailure) {
    appendFalseFailure(projectDir, {
      requirement: opts.markFalseFailure,
      reason: opts.reason.trim(),
      markedAt: new Date().toISOString(),
    });
    process.stdout.write(
      `\n  ${c.green}✔${c.reset}  ${opts.markFalseFailure} marked as a false failure.\n` +
        `     ${c.dim}${opts.reason.trim()}${c.reset}\n\n`
    );
  }

  if (opts.classify && opts.gap) {
    appendGapMark(projectDir, {
      requirement: opts.classify,
      gap: opts.gap,
      reason: opts.reason.trim(),
      markedAt: new Date().toISOString(),
    });
    if (!opts.json) {
      process.stdout.write(
        `\n  ${c.green}✔${c.reset}  ${opts.classify} classified as ${opts.gap === "spec-impl" ? "spec → implementation" : "intent → spec"}.\n` +
          `     ${c.dim}${opts.reason.trim()}${c.reset}\n\n`
      );
    }
  }

  let runs = readRuns(projectDir, opts.last);
  if (opts.capability) {
    const capabilities = requirementCapabilities(projectDir);
    const known = capabilityNames(capabilities);
    if (!known.includes(opts.capability)) {
      io.usage({ report: null }, [
        unknownCapability(opts.capability, known, "specgate harness report"),
      ]);
    }
    runs = onlyCapability(runs, (req) => capabilities.get(req) === opts.capability);
  }
  const named = (summary: HarnessReportSummary) =>
    opts.capability ? { ...summary, capability: opts.capability } : summary;
  if (runs.length === 0) {
    io.emit({ report: named(summarise([], [])), status: [] }, () => {
      process.stdout.write(
        ui.header("harness report") +
          ui.info("No runs recorded yet — each harness run writes one.") +
          ui.next("specgate harness run --dry-run", "see what it would do first")
      );
    });
    process.exit(EXIT.OK);
  }

  // C1: what each profile declares a run of it costs. Read from the project's
  // own profiles, and absent unless somebody wrote one.
  // Read from `.harness/profiles.yaml` directly, not through the config
  // reader: a project may declare profiles and never write a
  // `harness.config.yaml`, and going via the config made the estimate silently
  // absent there.
  let costHints: Record<string, number> = {};
  try {
    costHints = readCostHints(projectDir);
  } catch {
    /* a broken profiles file is `harness run`'s problem, not this read-only command's */
  }

  // REQ-509: the prices per token, to measure what the agents' tokens cost.
  let prices: Record<string, TokenPrices> = {};
  try {
    prices = readTokenPrices(projectDir);
  } catch {
    /* as the hints: a broken file is not this read-only command's problem */
  }
  const summary = {
    ...summarise(runs, readFalseFailures(projectDir), costHints, gapInputFor(projectDir), prices),
    // REQ-317: each role package, with the requirements it reached.
    packages: packageUse(runs as Parameters<typeof packageUse>[0]),
  };
  io.emit({ report: named(summary), status: [] }, () => {
    render(summary);
    if (summary.packages.length > 0) {
      process.stdout.write(
        ui.section("Role packages used") +
          summary.packages
            .map((p) => `    ${p.id.padEnd(26)}${p.requirements} requirement(s)\n`)
            .join("") +
          "\n"
      );
    }
  });
  process.exit(EXIT.OK);
}

if (require.main === module) main(process.argv.slice(2));

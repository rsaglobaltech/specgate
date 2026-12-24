import * as fs from "node:fs";
import * as path from "node:path";
import { BaseCommand } from "../../../lib/command";
import {
  detectStacks,
  offChecks,
  presetYaml,
  toolOutputs,
  withPreset,
  type Level,
} from "../../../lib/quality-presets";
import { ensureIgnored } from "../../../lib/sonar-local";
import { agentIo, wantsJson } from "../../../lib/agent";
import { error } from "../../../lib/diagnostics";
import { resolveProjectDir } from "../../../lib/project-root";
import * as ui from "../../../lib/ui";
import { c } from "../../../lib/ui";
import {
  HARNESS_CONFIG_FILE,
  readHarnessConfig,
} from "../../../../packages/core/src/infrastructure/HarnessConfigFile";
import type {
  QualityCheck,
  QualityConfig,
  Stage,
} from "../../../../packages/core/src/domain/QualityChecks";
import {
  dockerAvailable,
  ensureImage,
  gateContext,
  resolveRunner,
  archCheck,
  runCheck,
  runStages,
  sarifFindings,
  stagesPassed,
  baseUnknownMessage,
  checkMark,
} from "../../../lib/quality-run";
import { acceptFindings, shrinkFindings } from "../../../../packages/core/src/domain/Sarif";
import {
  QUALITY_BASELINE_FILE,
  readBaseline,
  writeBaseline,
} from "../../../../packages/core/src/infrastructure/QualityBaselineFile";

const NULL_SHAPE = { quality: null };

function usage(): void {
  process.stdout.write(
    `
  🔍 ${c.bold}specgate quality${c.reset} <init|list|doctor|run|baseline> [options]

  The quality and security checks of harness.config.yaml (ADR-0040).

    init [--level basic|strict] [--force]
                             write the checks of a level for the stack this project uses
                             (Maven, Gradle, npm/pnpm) — all in Docker, no account needed
    list                     each check: when it runs, whether it gates, how it runs here
    doctor [--pull]          the same, with what is missing; --pull fetches the images now
    run [--stage <s>] [--req <REQ>] [--base <ref>]
                             run the checks of a stage (attempt, end, ci; default attempt and end)
    baseline [--accept <check>]
                             run every check that writes SARIF and record its findings as the
                             debt that exists today, in .specgate/quality-baseline.json (commit
                             it); from then on only new findings fail. --accept: that check only

  Options: --project-dir <dir>, --json.

`
  );
}

export class QualityCommand extends BaseCommand {
  public execute(): void {
    const argv = this.args;
    if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
      usage();
      process.exit(argv.length === 0 ? 2 : 0);
    }
    const json = wantsJson(argv);
    const io = agentIo(json);
    const sub = argv[0];
    let projectDirArg = ".";
    let stage = "";
    let req = "";
    let base = "";
    let pull = false;
    let accept = "";
    let level = "basic";
    let force = false;
    for (let i = 1; i < argv.length; i += 1) {
      const a = argv[i];
      if (a === "--project-dir") projectDirArg = argv[++i] || ".";
      else if (a === "--stage") stage = argv[++i] || "";
      else if (a === "--req") req = argv[++i] || "";
      else if (a === "--base") base = argv[++i] || "";
      else if (a === "--pull") pull = true;
      else if (a === "--accept") accept = argv[++i] || "";
      else if (a === "--level") level = argv[++i] || "";
      else if (a === "--force") force = true;
      else if (a === "--json") continue;
      else
        io.usage(NULL_SHAPE, [
          error("unknown_flag", `Unknown argument for quality: ${a}`, {
            fix: "specgate quality --help",
          }),
        ]);
    }
    if (!["init", "list", "doctor", "run", "baseline"].includes(sub)) {
      io.usage(NULL_SHAPE, [
        error("unknown_subcommand", `quality has no ${sub}.`, { fix: "specgate quality --help" }),
      ]);
    }
    if (stage && !["attempt", "end", "ci"].includes(stage)) {
      io.usage(NULL_SHAPE, [
        error("quality_stage", `--stage is attempt, end or ci, not ${stage}.`, {
          fix: "specgate quality run --stage end",
        }),
      ]);
    }
    if (req && !/^REQ-\d+$/.test(req)) {
      io.usage(NULL_SHAPE, [
        error("quality_req", `--req takes a requirement id like REQ-007.`, {
          fix: "specgate quality run --req REQ-007",
        }),
      ]);
    }

    const projectDir = resolveProjectDir(projectDirArg);

    if (sub === "init") {
      // REQ-225: the checks of a level, for the stack the build files give away.
      if (level !== "basic" && level !== "strict") {
        io.usage(NULL_SHAPE, [
          error("quality_level", `--level is basic or strict, not ${level}.`, {
            fix: "specgate quality init --level strict",
          }),
        ]);
      }
      const file = path.join(projectDir, HARNESS_CONFIG_FILE);
      const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "harness_version: 1\n";
      if (/^checks:/m.test(current) && !force) {
        io.fail(NULL_SHAPE, [
          error("quality_exists", "harness.config.yaml already lists checks.", {
            fix: "specgate quality init --force replaces them (every other line is kept).",
          }),
        ]);
      }
      const stacks = detectStacks(projectDir);
      fs.writeFileSync(file, withPreset(current, presetYaml(projectDir, level as Level)), "utf8");
      // REQ-258: what each check and its tools write stays out of git; the baseline does not.
      for (const entry of toolOutputs(projectDir)) ensureIgnored(projectDir, entry);
      const written = readHarnessConfig(projectDir) || {};
      const checks = written.quality ? written.quality.checks.map((c) => c.name) : [];
      const off = offChecks(projectDir, level as Level);
      io.emit({ quality: { level, stacks, checks, off, file: HARNESS_CONFIG_FILE } }, () => {
        process.stdout.write(ui.header("quality init", [level, ...stacks].join(" · ")));
        process.stdout.write(`  ${checks.join(", ")}\n\n`);
        if (off.length > 0) {
          // REQ-1021: a check left off is said here, not only in a comment of the file.
          const pad = Math.max(...off.map((o) => o.check.length)) + 2;
          process.stdout.write(ui.section("Not on"));
          for (const o of off) process.stdout.write(`  ${o.check.padEnd(pad)}${o.reason}\n`);
          process.stdout.write("\n");
          if (off.some((o) => /^(coverage|mutation)\b/.test(o.check)))
            process.stdout.write(
              ui.warn("Until they are on, a test that checks nothing is not found.")
            );
          process.stdout.write("\n");
        }
        process.stdout.write(
          `  ${ui.muted("All in Docker. Next: specgate quality doctor --pull, then specgate quality baseline.")}\n\n`
        );
      });
      return;
    }

    let quality: QualityConfig | undefined;
    try {
      quality = (readHarnessConfig(projectDir) || {}).quality;
    } catch (err) {
      io.fail(NULL_SHAPE, [
        error("quality_config", (err as Error).message, { fix: "Correct harness.config.yaml." }),
      ]);
    }
    const config: QualityConfig = quality || {
      level: "",
      diffCoverage: null,
      mutationScore: null,
      checks: [],
      commitTypes: [],
    };

    if (sub === "list" || sub === "doctor") {
      const rows = config.checks.map((check) => {
        const how = resolveRunner(check);
        let pulled: string | null = null;
        if (pull && "runner" in how && how.runner === "docker") {
          const r = ensureImage(check.image);
          pulled = r.ok ? "pulled" : r.message;
        }
        return {
          name: check.name,
          when: check.when,
          gate: check.gate,
          runner: "runner" in how ? how.runner : null,
          image: check.image || null,
          unavailable: "skip" in how ? how.skip : null,
          ...(pulled ? { pulled } : {}),
        };
      });
      io.emit(
        {
          quality: {
            level: config.level || null,
            diffCoverage: config.diffCoverage,
            mutationScore: config.mutationScore,
            docker: sub === "doctor" ? dockerAvailable() : undefined,
            checks: rows,
          },
        },
        () => {
          process.stdout.write(ui.header(`quality ${sub}`));
          if (rows.length === 0) {
            process.stdout.write(
              `  ${ui.muted("No checks: add checks: to harness.config.yaml (ADR-0040).")}\n\n`
            );
            return;
          }
          for (const r of rows) {
            const how = r.runner
              ? `${r.runner}${r.image && r.runner === "docker" ? ` ${r.image.split("@")[0]}` : ""}`
              : "not runnable";
            const line = `${r.name.padEnd(18)} ${r.when.padEnd(8)} ${(r.gate ? "gates" : "advises").padEnd(8)} ${how}`;
            process.stdout.write(
              r.unavailable
                ? ui.warn(`${line} — ${r.unavailable}`) + "\n"
                : `  ${line}${r.pulled ? ui.muted(` · ${r.pulled}`) : ""}\n`
            );
          }
          if (sub === "doctor") {
            process.stdout.write(
              `\n  ${ui.muted(`Docker ${dockerAvailable() ? "answers" : "does not answer"}. Thresholds: diff coverage ${config.diffCoverage ?? "—"} %, mutation score ${config.mutationScore ?? "—"} %.`)}\n`
            );
          }
          process.stdout.write("\n");
        }
      );
      return;
    }

    if (sub === "baseline") {
      // REQ-222: the debt that exists today, recorded so that only new findings fail.
      // REQ-231: arch_cmd with arch_sarif is baselined as the check `arch`.
      const harnessCfg = readHarnessConfig(projectDir) || {};
      const withArch =
        harnessCfg.archCmd && harnessCfg.archSarif
          ? [...config.checks, archCheck(harnessCfg.archCmd, harnessCfg.archSarif)]
          : config.checks;
      const targets = withArch.filter((c) => c.sarif && (!accept || c.name === accept));
      if (accept && targets.length === 0) {
        io.usage(NULL_SHAPE, [
          error("quality_accept", `No check named ${accept} writes SARIF.`, {
            fix: "specgate quality list",
          }),
        ]);
      }
      if (targets.length === 0) {
        io.fail(NULL_SHAPE, [
          error(
            "quality_no_sarif",
            "No check writes SARIF: there is nothing to take a baseline of.",
            {
              fix: "Add sarif: <path> to the checks whose tool writes it (ADR-0040).",
            }
          ),
        ]);
      }
      const ctx = { ...gateContext(projectDir, "", base), changedFiles: [] };
      let baseline = readBaseline(projectDir);
      const taken: Array<{
        name: string;
        findings: number | null;
        skipped: string;
        kept?: number;
        fixed?: number;
        unrecorded?: number;
      }> = [];
      if (!json) process.stdout.write(ui.header("quality baseline"));
      // REQ-240: what a target reads is written first — Maven's bill of
      // materials before the scan of it — once, and not recorded itself.
      const ran = new Set<string>();
      const prepare = (check: QualityCheck) => {
        const need = withArch.find((c) => c.name === check.needs);
        if (!need || ran.has(need.name)) return;
        prepare(need);
        ran.add(need.name);
        if (json) runCheck(projectDir, need, ctx);
        else
          ui.task(
            need.name,
            () => runCheck(projectDir, need, ctx),
            (o) => ({ ok: o.ok })
          );
      };
      for (const check of targets) {
        prepare(check);
        const outcome = json
          ? runCheck(projectDir, check, ctx)
          : ui.task(
              check.name,
              () => runCheck(projectDir, check, ctx),
              (o) => ({ ok: !o.skipped })
            );
        const findings = outcome.skipped ? null : sarifFindings(projectDir, check);
        // REQ-940: a check already recorded only loses what was fixed, unless
        // it is accepted on purpose.
        let counts: { kept: number; fixed: number; unrecorded: number } | null = null;
        if (findings && accept) baseline = acceptFindings(baseline, check.name, findings);
        else if (findings && !baseline.checks[check.name]) {
          baseline = acceptFindings(baseline, check.name, findings);
        } else if (findings) {
          const shrunk = shrinkFindings(baseline, check.name, findings, ctx.renamed || {});
          baseline = shrunk.baseline;
          counts = { kept: shrunk.kept, fixed: shrunk.fixed, unrecorded: shrunk.unrecorded };
        }
        taken.push({
          name: check.name,
          findings: findings ? (counts ? counts.kept : findings.length) : null,
          skipped: outcome.skipped || (findings ? "" : `it wrote no SARIF at ${check.sarif}`),
          ...(counts || {}),
        });
      }
      writeBaseline(projectDir, baseline);
      io.emit(
        { quality: { baseline: QUALITY_BASELINE_FILE.split("\\").join("/"), checks: taken } },
        () => {
          for (const t of taken) {
            if (t.findings === null) {
              process.stdout.write(ui.warn(`${t.name}: not recorded — ${t.skipped}`) + "\n");
              continue;
            }
            const kept =
              t.fixed !== undefined
                ? `${t.findings} kept, ${t.fixed} fixed and removed`
                : `${t.findings} finding(s) accepted as existing debt`;
            process.stdout.write(`  ${t.name.padEnd(18)} ${kept}\n`);
            if (t.unrecorded) {
              process.stdout.write(
                ui.warn(
                  `${t.name}: ${t.unrecorded} new finding(s) not recorded — the baseline only shrinks. To record them: specgate quality baseline --accept ${t.name}`
                ) + "\n"
              );
            }
          }
          process.stdout.write(
            `\n  ${ui.muted(`Written to ${QUALITY_BASELINE_FILE.split("\\").join("/")}: commit it. Only new findings fail from now on.`)}\n\n`
          );
        }
      );
      return;
    }

    // run
    const stages: Stage[] = stage ? [stage as Stage] : ["attempt", "end"];
    const ctx = gateContext(projectDir, req, base);
    if (!json) process.stdout.write(ui.header("quality run", stages.join(" + ")));
    // REQ-911: under the ci stage a missing base fails as a check; here it warns.
    if (!json && !stages.includes("ci") && ctx.baseKnown === false)
      process.stdout.write(ui.warn(baseUnknownMessage(ctx.baseSaid || undefined)) + "\n");
    const outcomes = runStages(projectDir, config, stages, ctx, (check, run) =>
      json ? run() : ui.task(`${check.name}`, run, (o) => checkMark(o, stages.includes("ci")))
    );
    if (!json) {
      for (const o of outcomes) {
        if (o.skipped) process.stdout.write(`  ${ui.muted(`${o.name}: not run — ${o.skipped}`)}\n`);
        else if (!o.ok && o.output)
          process.stdout.write(
            o.output
              .split("\n")
              .map((l) => `     ${l}`)
              .join("\n") + "\n"
          );
      }
    }
    const ok = stagesPassed(outcomes, stages.includes("ci"));
    const shape = {
      // REQ-239: the last lines a check printed, to read a failure without rerunning it.
      quality: {
        stages,
        // REQ-920: the base measured against, and where it came from.
        base: ctx.baseRef,
        changed: ctx.changedFiles,
        outcomes: outcomes.map(({ output, ...rest }) => ({
          ...rest,
          output: (output || "").split(/\r?\n/).slice(-30).join("\n"),
        })),
      },
    };
    if (!ok) {
      io.fail(shape, [
        error(
          "quality_failed",
          `Failed: ${outcomes
            .filter((o) => o.gate && (o.skipped ? stages.includes("ci") : !o.ok))
            .map((o) => o.name)
            .join(", ")}.`,
          { fix: "Fix what the checks report, then run `specgate quality run` again." }
        ),
      ]);
    }
    // REQ-959: each kind counted apart — a check that did not run is not a pass.
    const count = (kind: string) =>
      outcomes.filter((o) => checkMark(o, stages.includes("ci")).kind === kind).length;
    const said = (["passed", "advised", "did not run"] as const)
      .map((k) => [count(k === "did not run" ? "not run" : k), k] as const)
      .filter(([n]) => n > 0)
      .map(([n, k]) => `${n} ${k}`)
      .join(", ");
    io.emit(shape, () =>
      process.stdout.write(`\n  ${c.ok}${ui.sym.ok}${c.reset}  ${said || "no check ran"}\n\n`)
    );
  }
}

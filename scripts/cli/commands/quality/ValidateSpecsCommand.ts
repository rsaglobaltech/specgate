import { withoutSkippedTests } from "../../../../packages/core/src/domain/SkippedTests";
import { bddFindings, inOpenChange } from "../../../lib/bdd";
import { trustFindings } from "../../../lib/trust";
import { readHarnessConfig } from "../../../../packages/core/src/infrastructure/HarnessConfigFile";
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { parseYamlLite } from "../../../../packages/core/src/domain/YamlLite";
import type { YamlDocument } from "../../../../packages/core/src/domain/YamlLite";
import { listChangeIds } from "../../../../packages/core/src/infrastructure/ChangeWorkspace";
import { ValidateChangeUseCase } from "../../../../packages/core/src/application/ValidateChangeUseCase";
import { DiskProjectRepository } from "../../../../packages/core/src/infrastructure/DiskProjectRepository";
import { formatDiagnostic, error, info, warning } from "../../../lib/diagnostics";
import type { Diagnostic } from "../../../lib/diagnostics";
import { scopeDiagnostics, sealDiagnostics } from "../../../lib/approvals";
import * as ui from "../../../lib/ui";
import { leavingRequirements, unwrittenChanges } from "../../../lib/in-flight";
import { checkAgainstLock } from "../../../specops/against_lock";
import { requirementGraphFromProject } from "../../../lib/requirement-graph";
import { apiReferenceProblems } from "../../../lib/contracts";
import { SHARED_PATHS } from "../../../../packages/core/src/domain/MultiStack";
import {
  skippedScenarios,
  linkIsUnevidenced,
  usesNamingConvention,
} from "../../../../packages/core/src/domain/ScenarioCoverage";
import {
  countDraftExempt,
  DELIVERED_STATUS,
} from "../../../../packages/core/src/domain/TraceabilityFormat";
import * as crypto from "node:crypto";
import { agentIo, wantsJson, EXIT, AgentIo } from "../../../lib/agent";
import { findUnresolvedPlaceholders, PLACEHOLDER_RE } from "../../../lib/placeholders";
import { BaseCommand } from "../../../lib/command";
import {
  GATE_POLICY_FILE,
  describePolicy,
  levelOf,
  notEnforcedYet,
  readGatePolicy,
  today,
} from "../../../lib/gate-policy";
import type { GatePolicy, Rule } from "../../../lib/gate-policy";
import {
  judgeUsageSignals,
  NO_USAGE_SIGNAL_TAG,
} from "../../../../packages/core/src/domain/UsageSignal";
import type { UsageScenario } from "../../../../packages/core/src/domain/UsageSignal";
import { readSourceFiles } from "../../../../packages/core/src/infrastructure/DerivedMatrixSources";
import { parseGherkin } from "../../../../packages/core/src/domain/Gherkin";
import { RequirementPlan } from "../../../../packages/core/src/domain/RequirementPlan";
import {
  describeWaiver,
  expiredWaivers,
  waivedFinding,
  waiverFor,
  type Waiver,
} from "../../../lib/gate-waivers";
import {
  applyBaseline,
  baselineOf,
  parseBaseline,
  BASELINE_FILE,
  type BaselineEntry,
  type GateBaseline,
} from "../../../../packages/core/src/domain/GateBaseline";
import { journeyDiagnostics } from "../../../lib/journeys";
import { onlyJourneys } from "../../../../packages/core/src/domain/Journeys";
import {
  actorFindings,
  glossaryFindings,
  ruleFindings,
  staleDiagramFindings,
  stateMachineFindings,
} from "../../../lib/domain-docs";
import { citedSources } from "../../../../packages/core/src/domain/ReverseDraft";
import type { ValidationFinding } from "../../../../packages/core/src/domain/ValidationReport";
import { ValidateProjectUseCase } from "../../../../packages/core/src/application/ValidateProjectUseCase";
import { DiskTraceabilityRepository } from "../../../../packages/core/src/infrastructure/DiskTraceabilityRepository";
import { RICH_HEADER, withStatus } from "../../../../packages/core/src/domain/TraceabilityFormat";
import { findCliRoot } from "../../../lib/project-root";
import {
  analyseGherkinSource,
  QUALITY_CODES,
} from "../../../../packages/core/src/domain/GherkinQuality";

/** Scenario findings that make a suite report a pass it did not run. */
const SUITE_LIES = new Set<string>([
  QUALITY_CODES.NO_STEPS,
  QUALITY_CODES.KEYWORD_CASE,
  QUALITY_CODES.OUTLINE_WITHOUT_EXAMPLES,
]);
import { specgateTagsIn } from "../../../../packages/core/src/domain/GherkinTags";
import { parseTraceabilityRows } from "../../../../packages/core/src/domain/TraceabilityFormat";
import { useCaseCoverage } from "../../../../packages/core/src/domain/UseCaseDelta";
import type { MatrixRow } from "../../../../packages/core/src/domain/TraceabilityFormat";
import { analyseRequirementText } from "../../../../packages/core/src/domain/RequirementSyntax";
import {
  isDerivedMatrix,
  unreadTraceLines,
} from "../../../../packages/core/src/domain/DerivedMatrix";
import { strayTraceWords } from "../../../../packages/core/src/domain/SpecParser";
import { derivedMatrixFor, sameMatrix } from "../spec/MatrixCommand";
import {
  declaredPaths,
  artifactFile,
} from "../../../../packages/core/src/domain/DeclaredArtifacts";
import {
  parseSpec,
  blockText,
  requirementKey,
} from "../../../../packages/core/src/domain/SpecParser";
import { CAPABILITIES_DIR } from "../../../../packages/core/src/infrastructure/ChangeWorkspace";
import {
  extractRequirementSections,
  templateObligationLines,
} from "../../../../packages/core/src/domain/SpecSections";

/**
 * A traceability row as the checks read it. The parser returns rich rows or
 * legacy four-column ones; every column a check reads is optional because a
 * legacy row lacks most of them.
 */

/** A `projects:` entry of specops.config.yaml: a path, or `{ path }`. */
type MonorepoEntry = string | { path?: string } | null | undefined;

export class ValidateSpecsCommand extends BaseCommand {
  /** Set first thing in `execute()`; null only while the command is being built. */
  private io: AgentIo | null = null;
  /**
   * REQ-637: each entity's state machine, against the requirements the matrix
   * holds. Its warnings — a state nothing reaches, one with no way out, a
   * transition no requirement asks for — are reported; its errors fail.
   */
  private checkStateMachines(targetDir: string, traceContent: string) {
    const requirements = new Set(
      parseTraceabilityRows(traceContent)
        .rows.map((r) => r.requirement)
        .filter((r): r is string => !!r)
    );
    const findings = stateMachineFindings(targetDir, requirements);
    this.notes.push(...findings.filter((f) => f.severity === "warning"));
    const errors = this.judge(
      "state_machines",
      findings.filter((f) => f.severity === "error")
    );
    if (errors.length === 0) return;
    if (this.agent.json) {
      this.agent.fail({ validation: null }, [...this.notes, ...errors]);
      return;
    }
    this.logError(`State machines that do not hold: ${errors.length}`);
    for (const f of errors) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    this.logFix([
      "Correct the machine in a change: specgate propose <id>, then its",
      "state-machines/<Entity>.md delta (ADDED/MODIFIED/REMOVED); archive applies it.",
    ]);
    process.exit(1);
  }

  /**
   * Said with the verdict, pass or fail: what the baseline let through and
   * what it holds that is gone (REQ-531), and cited evidence that is gone (REQ-530).
   */
  private notes: Diagnostic[] = [];

  /**
   * approved-delta REQ-740, REQ-741: what a person approved is what the gate
   * judges. A requirement of an approved change that changed, was added or is
   * gone since its approval fails; an approval that sealed nothing is said so.
   */
  private checkApprovedRequirements(targetDir: string, ids: string[]): void {
    const errors: Diagnostic[] = [];
    for (const id of ids) {
      const found = sealDiagnostics(targetDir, id);
      this.notes.push(...found.warnings);
      errors.push(...found.errors);
    }
    // REQ-744: and the files a delivery adds are the ones its design names.
    const scope = scopeDiagnostics(targetDir, ids);
    this.notes.push(...scope.warnings);
    errors.push(...scope.errors);
    if (errors.length === 0) return;
    if (this.agent.json) {
      this.agent.fail({ validation: null }, [...this.notes, ...errors]);
      return;
    }
    this.logError("What was approved is not what is here:");
    for (const d of errors) process.stderr.write(`  ${formatDiagnostic(d)}\n`);
    process.exit(1);
  }

  /** The channel, for the checks — every one of them runs after `execute()` set it. */
  private get agent(): AgentIo {
    return this.io!;
  }

  private logInfo(msg: string) {
    const stream = this.io && this.io.json ? process.stderr : process.stdout;
    // "✅ …" is the verdict, "- …" a detail under it; anything else is a note.
    if (msg.startsWith("✅ ")) stream.write(ui.ok(ui.bold(msg.slice(2))));
    else if (msg.startsWith("- "))
      stream.write(`     ${ui.muted(ui.sym.bullet)} ${msg.slice(2)}\n`);
    else stream.write(ui.info(msg));
  }
  private logError(msg: string) {
    process.stderr.write(ui.fail(msg));
  }

  private usage() {
    process.stdout.write(
      "🔎 Usage:\n" +
        "  specgate validate <project_dir> [--strict] [--strict-tdd] [--strict-scenarios] " +
        "  [--strict-coverage] " +
        "[--strict-requirements] [--strict-links] [--against-lock]\n\n" +
        "Checks:\n" +
        "- minimum SDD structure\n" +
        "- required files\n" +
        "- at least one .feature file\n" +
        "- unresolved placeholders ({{...}})\n" +
        "- feature coverage in traceability.md\n" +
        "- allowed status values in traceability.md\n" +
        "- expected DDD Lite document headers when present\n\n" +
        "--against-lock additionally enforces:\n" +
        "- Every requirement the locked packs declare is present in the matrix\n" +
        "- Its scenario and feature file still match what the pack declares\n\n" +
        "--strict-scenarios additionally enforces, over features/**/*.feature:\n" +
        "- No scenario Cucumber would see as empty (upper-case keywords are the usual cause)\n" +
        "- Every scenario has a When and a Then, at least three steps and a title that names the behaviour\n" +
        "- No vague, unfalsifiable step text; no Scenario Outline without Examples\n\n" +
        "--strict-tdd additionally enforces:\n" +
        "- No 'Test Artifact = TBD' when Status is In Dev or later\n" +
        "- Every requirement has at least one traceability row\n" +
        "- Every scenario row has a non-empty Scenario ID\n\n" +
        "--strict-requirements additionally enforces, over docs/specs/capabilities/**/spec.md:\n" +
        "- Every requirement states an obligation (SHALL / MUST / SHOULD / MAY / DEBE / DEBERÁ)\n" +
        "- A requirement that opens with IF resolves with THEN in the same sentence\n\n" +
        "--strict is the gate: every check below, in one flag. Prefer it — the\n" +
        "individual flags exist so an existing CI invocation keeps meaning what it meant.\n\n" +
        "--strict-coverage additionally enforces:\n" +
        "- Every scenario in a declared feature file is named by the test artifact that\n" +
        "  claims to prove it\n" +
        "- Every declared test artifact names its requirement or one of its scenarios —\n" +
        "  a path that exists is not evidence that it proves anything\n" +
        "  Both are name matches, so this is opt-in: it does not run your suite\n\n" +
        "--strict-links additionally enforces:\n" +
        "- Every Feature file / Technical artifact / Test artifact the matrix declares as a\n" +
        "  path still exists on disk\n"
    );
  }

  private logFix(lines: string | string[]) {
    for (const line of Array.isArray(lines) ? lines : [lines]) {
      process.stderr.write(`     ${ui.muted(line)}\n`);
    }
  }

  /**
   * A project written before 0.19 marks its specs with the tool's first name.
   * Specgate no longer reads those markers (ADR-0032), so the matrix would lose
   * every trace without a word — say it, and how to migrate.
   */
  private failOnOldFormat(targetDir: string) {
    const OLD = "csda";
    // A marker starts its line; prose that quotes one (an ADR, say) does not.
    const marker = new RegExp(`^[ \\t]*(<!--|#)\\s*${OLD}:`, "m");
    const roots = ["spec.md", "docs/specs", "features"].map((r) => path.join(targetDir, r));
    const files: string[] = [];
    const walk = (p: string) => {
      if (!fs.existsSync(p)) return;
      if (fs.statSync(p).isDirectory()) {
        for (const e of fs.readdirSync(p)) walk(path.join(p, e));
      } else if (/\.(md|feature)$/.test(p)) files.push(p);
    };
    roots.forEach(walk);
    const marked = files.filter((f) => marker.test(fs.readFileSync(f, "utf8")));
    const oldDir = fs.existsSync(path.join(targetDir, `.${OLD}`));
    if (marked.length === 0 && !oldDir) return;
    const where = [
      ...(oldDir ? [`.${OLD}/`] : []),
      ...marked.slice(0, 5).map((f) => path.relative(targetDir, f)),
      ...(marked.length > 5 ? [`… and ${marked.length - 5} more`] : []),
    ];
    this.fail(
      "old_format",
      `This project uses Specgate's old format (\`${OLD}:\` markers), which is no longer read: ${where.join(", ")}`,
      1,
      [
        "Migrate it once (ADR-0032), then run validate again:",
        `  git grep -lI ${OLD} | xargs perl -pi -e 's/${OLD.toUpperCase()}_/SPECGATE_/g; s/${OLD}/specgate/g'`,
        `  [ -d .${OLD} ] && git mv .${OLD} .specgate`,
      ]
    );
  }

  /** A `specgate:trace` line outside every requirement section is read by nothing (#79). */
  private warnUnreadTraces(targetDir: string) {
    const files = ["spec.md"];
    const caps = path.join(targetDir, CAPABILITIES_DIR);
    if (fs.existsSync(caps)) {
      for (const e of fs.readdirSync(caps, { withFileTypes: true })) {
        if (e.isDirectory()) files.push(path.join(CAPABILITIES_DIR, e.name, "spec.md"));
      }
    }
    for (const rel of files) {
      const full = path.join(targetDir, rel);
      if (!fs.existsSync(full)) continue;
      const text = fs.readFileSync(full, "utf8");
      const where = rel.split(path.sep).join("/");
      for (const line of unreadTraceLines(text)) {
        this.logWarn(
          `${where}:${line}: this specgate:trace line is not inside a requirement section, so nothing reads it — move it under its \`## REQ-NNN\` heading.`
        );
      }
      // REQ-798: a value cut at a space is read short, silently.
      for (const s of strayTraceWords(text)) {
        this.logWarn(
          `${where}:${s.line}: ${s.key}=${s.meant} is read as ${s.key}=${s.read} — quote it: ${s.key}="${s.meant}".`
        );
      }
    }
  }

  private logWarn(msg: string) {
    const stream = this.io && this.io.json ? process.stderr : process.stdout;
    stream.write(ui.warn(msg));
  }

  /**
   * The rules the gate policy reports instead of failing (issue #494): set by
   * `execute()` from `.specgate/gate.yaml` under `--strict`, minus any rule an
   * individual `--strict-*` flag asks for, which fails as it always did.
   */
  private reportedOnly = new Set<Rule>();
  /** Whether a template obligation fails this run: the rule is asked for, and not as a warning. */
  private failsOnTemplateObligations = false;
  private policyNote = "";

  /**
   * `use_cases` (REQ-627, #543): every requirement names a use case the
   * catalog has, every use case is delivered, no template row is left.
   */
  private checkUseCases(targetDir: string, traceContent: string) {
    const catalog = path.join(targetDir, "docs", "specs", "use-cases.md");
    const found = useCaseCoverage(
      parseTraceabilityRows(traceContent).rows.map((r) => ({
        requirement: r.requirement ?? "",
        useCase: r.useCase ?? "",
      })),
      fs.existsSync(catalog) ? fs.readFileSync(catalog, "utf8") : null,
      // REQ-633: the specifications written so far.
      new Set(
        (fs.existsSync(path.join(targetDir, "docs", "specs", "use-cases"))
          ? fs.readdirSync(path.join(targetDir, "docs", "specs", "use-cases"))
          : []
        )
          .map((f) => /^(UC-\d+)\.md$/.exec(f)?.[1])
          .filter((x): x is string => !!x)
      )
    ).map((f) =>
      error(f.code, f.message, {
        file: "docs/specs/use-cases.md",
        ...(f.target ? { target: f.target } : {}),
        fix: f.fix,
      })
    );
    const findings = this.judge("use_cases", found);
    if (findings.length === 0) return;
    if (this.agent.json) {
      this.agent.fail({ validation: null }, findings);
      return;
    }
    this.logError(`Requirements and use cases that do not meet: ${findings.length}`);
    for (const f of findings) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    this.logFix([
      "AGENTS.md asks that every flow be a use case of docs/specs/use-cases.md;",
      "this rule is what checks it. Set `use_cases: warning` in .specgate/gate.yaml",
      "while the catalog is being written.",
    ]);
    process.exit(1);
  }

  /** REQ-891: the waivers of `.specgate/gate.yaml`, set by `execute()` under `--strict`. */
  private waivers: readonly Waiver[] = [];

  /**
   * A family's findings, judged by the policy: each one a waiver accepts is
   * reported as `gate_finding_waived` (REQ-891), the rest reported when the
   * rule is a warning. What is left fails; empty, the caller goes on.
   */
  private judge(rule: Rule, findings: readonly Diagnostic[]): Diagnostic[] {
    const left: Diagnostic[] = [];
    for (const f of findings) {
      const w = waiverFor(this.waivers, rule, f);
      if (!w) {
        left.push(f);
        continue;
      }
      const d = waivedFinding(f, w);
      this.notes.push(d);
      if (!this.agent.json) this.logWarn(d.message);
    }
    if (left.length === 0) return [];
    return this.reportOnly(rule, left) ? [] : left;
  }

  /**
   * usage-signal REQ-886 … REQ-889: with `usage_signal:` in the policy, each
   * delivered scenario has a call of `calls:` naming it in the code under
   * `paths:`, or its requirement's, or is tagged `@no-usage-signal` with a
   * reason. Missing fails under `required: true`, is reported under `warn`.
   */
  private checkUsageSignal(
    targetDir: string,
    traceContent: string,
    delivering: string,
    policy: GatePolicy
  ) {
    const usage = policy.usageSignal;
    if (!usage) return;
    const scenarios: UsageScenario[] = [];
    const features = new Map<
      string,
      { text: string; doc: ReturnType<typeof parseGherkin> } | null
    >();
    const featureOf = (rel: string) => {
      if (!features.has(rel)) {
        try {
          const text = fs.readFileSync(path.join(targetDir, rel), "utf8").replace(/\r\n/g, "\n");
          features.set(rel, { text, doc: parseGherkin(text) });
        } catch {
          features.set(rel, null);
        }
      }
      return features.get(rel) || null;
    };
    const cell = (v: string | undefined) =>
      String(v || "")
        .split(",")
        .map((x) => x.replace(/`/g, "").trim())
        .filter((x) => RequirementPlan.isMeaningful(x));
    for (const row of parseTraceabilityRows(traceContent).rows || []) {
      const requirement = String(row.requirement || "").trim();
      if (!/^REQ-/.test(requirement)) continue;
      const status = String(row.status || "").trim();
      if (!RequirementPlan.DONE_STATUSES.has(status) && requirement !== delivering) continue;
      const feature = cell(row.featureFile)[0];
      const code = cell(row.technicalArtifact);
      const ids = cell(row.scenarioId);
      for (const scenario of ids.length > 0 ? ids : [null]) {
        const read = feature && scenario ? featureOf(feature) : null;
        const found = read?.doc.scenarios.find((x) => x.tags.includes(`@${scenario}`));
        let exempt: { reason: string } | undefined;
        if (read && found && found.tags.includes(NO_USAGE_SIGNAL_TAG)) {
          // The description: the lines between the scenario's title and its first step.
          const lines = read.text.split("\n");
          const end = found.steps.length > 0 ? found.steps[0].line - 1 : lines.length;
          const reason = lines
            .slice(found.line, end)
            .map((l) => l.trim())
            .filter((l) => l && !l.startsWith("#"))
            .join(" ");
          exempt = { reason };
        }
        scenarios.push({
          requirement,
          scenario,
          ...(feature ? { feature } : {}),
          ...(found ? { line: found.line } : {}),
          ...(exempt ? { exempt } : {}),
          code,
        });
      }
    }
    const { diagnostics } = judgeUsageSignals(
      scenarios,
      readSourceFiles(targetDir).code,
      usage,
      !notEnforcedYet(policy)
    );
    const errors = diagnostics.filter((d) => d.severity === "error");
    if (errors.length > 0) {
      if (this.agent.json) {
        this.agent.fail({ validation: null }, [...this.notes, ...diagnostics]);
        return;
      }
      this.logError(`Delivered scenarios with no usage signal: ${errors.length}`);
      for (const d of errors) {
        process.stderr.write(`  ${formatDiagnostic(d)}\n`);
        if (d.fix) process.stderr.write(`    fix: ${d.fix}\n`);
      }
      process.exit(1);
    }
    this.notes.push(...diagnostics);
    if (!this.agent.json) {
      for (const d of diagnostics.filter((x) => x.severity === "warning")) {
        this.logWarn(formatDiagnostic(d));
        if (d.fix) this.logFix(d.fix);
      }
    }
  }

  /**
   * A family's findings under a rule set to `warning`: kept as warnings with
   * the verdict, the gate goes on. True when the caller must not fail.
   */
  private reportOnly(rule: Rule, findings: readonly Diagnostic[]): boolean {
    if (!this.reportedOnly.has(rule)) return false;
    const why = this.policyNote || `${GATE_POLICY_FILE} sets ${rule} to warning`;
    this.notes.push(
      ...findings.map((f) => warning(f.code, f.message, { ...f, fix: f.fix })),
      warning(
        "gate_rule_reported",
        `${findings.length} ${rule} finding(s) reported, not failed: ${why}.`,
        {
          target: rule,
          fix: `Fix them, or set \`${rule}: error\` in ${GATE_POLICY_FILE} once they are.`,
        }
      )
    );
    if (!this.agent.json) {
      this.logWarn(`${rule}: ${findings.length} finding(s) reported, not failed — ${why}`);
      for (const f of findings)
        process.stdout.write(`  ${formatDiagnostic({ ...f, severity: "warning" })}\n`);
    }
    return true;
  }

  /**
   * True when the only Gherkin in the project is the placeholder `adopt` writes.
   *
   * `adopt` installs a skeleton and a baseline scenario so that `validate` passes
   * on day one — deliberately, because a gate that rejects a fresh adoption is a
   * gate nobody installs. The cost is that a project which never retro-filled a
   * single requirement is indistinguishable from a healthy one at the only place
   * most people look: the CI gate. Seen on `lixi-platform`, adopted months ago,
   * still one placeholder requirement against 297 real tests (H15).
   *
   * So: still a pass, never an error — but it says so.
   */
  private isAdoptionSkeletonOnly(targetDir: string, featureFiles: string[]) {
    if (featureFiles.length !== 1) return false;
    const rel = path.relative(targetDir, featureFiles[0]).split(path.sep).join("/");
    return rel === "features/adoption/baseline.feature";
  }

  private fail(code: string, msg: string, exitCode = 1, fix: string | string[] | null = null) {
    const fixLines = fix ? (Array.isArray(fix) ? fix : [fix]) : [];
    if (this.io && this.io.json) {
      const diag = error(code, msg, fixLines.length ? { fix: fixLines.join(" ") } : undefined);
      if (exitCode === EXIT.USAGE) this.io.usage({ validation: null }, [diag]);
      this.io.fail({ validation: null }, [...this.notes, diag]);
      return;
    }
    this.logError(msg);
    if (fixLines.length) this.logFix(fixLines);
    process.exit(exitCode);
  }

  /**
   * A shared spec that is only shared by convention is not shared.
   *
   * `init --multi-stack` symlinks spec.md, features/ and the ADR index into
   * every stack, so there is one file with several names. Windows refuses to
   * create symlinks without Developer Mode, and scaffolding copies instead —
   * at which point "shared" is a claim rather than a fact, and the three stacks
   * can quietly start describing different products.
   *
   * So the guarantee moves into the gate: a copy that no longer matches the
   * root is an error. Symlinked trees skip this, because they cannot drift.
   */
  private sharedSpecDrift(rootDir: string, projectRel: string): string[] {
    const digest = (target: string): string => {
      const h = crypto.createHash("sha256");
      const stat = fs.statSync(target);
      if (stat.isFile()) {
        h.update(fs.readFileSync(target));
        return h.digest("hex");
      }
      const entries: string[] = [];
      const walkInto = (dir: string) => {
        for (const name of fs.readdirSync(dir).sort()) {
          const full = path.join(dir, name);
          if (fs.statSync(full).isDirectory()) walkInto(full);
          else entries.push(path.relative(target, full).split(path.sep).join("/"));
        }
      };
      walkInto(target);
      for (const rel of entries) {
        h.update(rel);
        h.update(fs.readFileSync(path.join(target, rel)));
      }
      return h.digest("hex");
    };

    const drifted: string[] = [];
    for (const shared of SHARED_PATHS) {
      const atRoot = path.join(rootDir, shared);
      const inProject = path.join(projectRel, shared);
      if (!fs.existsSync(atRoot) || !fs.existsSync(inProject)) continue;
      // A link cannot drift from what it points at.
      const link = fs.lstatSync(inProject, { throwIfNoEntry: false });
      if (link && link.isSymbolicLink()) continue;
      try {
        if (digest(atRoot) !== digest(inProject)) drifted.push(shared);
      } catch {
        // Unreadable is a different problem, and the normal checks report it.
      }
    }
    return drifted;
  }

  private validateMonorepo(
    targetDir: string,
    strictTdd: boolean,
    strictScenarios: boolean,
    strictRequirements: boolean,
    strictLinks: boolean,
    strictCoverage: boolean
  ) {
    const cfgPath = path.join(targetDir, "specops.config.yaml");
    if (!fs.existsSync(cfgPath)) return null;
    let cfg: YamlDocument;
    try {
      cfg = parseYamlLite(fs.readFileSync(cfgPath, "utf8"));
    } catch {
      return null;
    }
    const projects: MonorepoEntry[] | null =
      cfg && Array.isArray(cfg.projects) ? cfg.projects : null;
    if (!projects || projects.length === 0) return null;

    this.logInfo(`Monorepo: validating ${projects.length} project(s) from specops.config.yaml`);
    const results = [];
    for (const entry of projects) {
      const rel = typeof entry === "string" ? entry : entry && entry.path;
      if (!rel) {
        results.push({ project: String(entry), ok: false, detail: "invalid projects entry" });
        continue;
      }
      const subDir = path.join(targetDir, rel);
      process.stdout.write("\n" + ui.section(rel));
      if (!fs.existsSync(subDir)) {
        this.logError(`Project directory not found: ${rel}`);
        this.logFix(`Fix the 'projects:' entry in specops.config.yaml or create ${rel}.`);
        results.push({ project: rel, ok: false, detail: "directory not found" });
        continue;
      }
      const root = findCliRoot(__dirname);
      const scriptPath = fs.existsSync(path.join(root, "dist", "scripts", "validate_specs.js"))
        ? path.join(root, "dist", "scripts", "validate_specs.js")
        : path.join(root, "scripts", "validate_specs.js");
      const args = [scriptPath, subDir];
      if (strictTdd) args.push("--strict-tdd");
      if (strictScenarios) args.push("--strict-scenarios");
      if (strictRequirements) args.push("--strict-requirements");
      if (strictLinks) args.push("--strict-links");
      if (strictCoverage) args.push("--strict-coverage");
      // Each project's own run is a section of this one, not a command of its own.
      const r = spawnSync(process.execPath, args, {
        encoding: "utf8",
        env: { ...process.env, SPECGATE_NESTED: "1" },
      });
      process.stdout.write(r.stdout || "");
      process.stderr.write(r.stderr || "");

      const drifted = this.sharedSpecDrift(targetDir, subDir);
      if (drifted.length > 0) {
        this.logError(
          `Shared spec has drifted in ${rel}: ${drifted.join(", ")} no longer matches the root`
        );
        this.logFix([
          "These paths are meant to be one artifact for the whole tree. They were copied",
          "rather than symlinked (this platform would not create links), so an edit in one",
          "stack does not reach the others.",
          `Fix: copy the root's version over ${rel}'s, or move the edit to the root and`,
          "copy outward — then commit both.",
        ]);
        results.push({ project: rel, ok: false, detail: "shared spec drift" });
        continue;
      }

      results.push({ project: rel, ok: r.status === 0 });
    }

    const failures = results.filter((r) => !r.ok);
    process.stdout.write("\n" + ui.section("Monorepo summary"));
    for (const r of results) {
      const line = `${r.project}${r.detail ? ui.muted(` (${r.detail})`) : ""}`;
      process.stdout.write(r.ok ? ui.ok(line) : ui.fail(line));
    }
    process.stdout.write(
      `\n  ${ui.progress(results.length - failures.length, results.length, "project(s) passed")}\n\n`
    );
    return { failures: failures.length };
  }

  /**
   * `--strict-scenarios`: the pack's quality rules, applied where the harness
   * actually runs (A3).
   *
   * `docs/specs/harness.md` says the gate is only as strong as its scenarios,
   * and until now the rules that enforce that lived in `pack lint` and judged
   * one thing: a `pack.yaml`. But a project's features arrive by three routes
   * that never touch `pack lint` — `change archive`, `req add`, and a person
   * with an editor. This closes that gap by reading the same domain rules.
   *
   * **Why a flag and not the default.** A project brought in with `specgate adopt`
   * can have dozens of weak features written long before this tool existed;
   * failing its first `validate` would teach people to skip the gate. `specgate
   * doctor` reports the same findings as advisories, which is the gradual path
   * this tool uses everywhere else. Under the flag, warnings fail too — asking
   * for strict and getting lenient is the H14 mistake in a different costume.
   */
  private checkScenarioQuality(targetDir: string, featureFiles: string[], delivering = "") {
    const owed = this.featureFilesOwed(targetDir, delivering);
    const all = [];
    for (const file of featureFiles.slice().sort()) {
      const rel = path.relative(targetDir, file).split(path.sep).join("/");
      const found = analyseGherkinSource(fs.readFileSync(file, "utf8"), rel);
      // A scenario Cucumber reports as passing without running anything lies
      // whatever the row's status (H14). The rest is owed on delivery.
      all.push(...(owed(rel) ? found : found.filter((d) => SUITE_LIES.has(d.code))));
    }
    const findings = this.judge("scenarios", all);
    if (findings.length === 0) return;

    // `apply` on a requirement fresh from `new` owes two rewrites: the
    // scenario's placeholders and the obligation's sentence. Said one at a
    // time, the second came as a second refusal (first-use journey, 2026-11-20).
    const alsoOwed =
      delivering && this.failsOnTemplateObligations
        ? this.templateObligations(targetDir, delivering).filter((f) => f.target === delivering)
        : [];
    if (this.agent.json) {
      this.agent.fail({ validation: null }, [...findings, ...alsoOwed]);
      return;
    }
    const errs = findings.filter((f) => f.severity === "error");
    this.logError(
      `--strict-scenarios violations detected: ${findings.length} ` +
        `(${errs.length} that make a scenario pass without testing anything)`
    );
    for (const f of findings) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    this.logFix([
      "Fix the errors first: a scenario Cucumber sees as empty reports `0 steps · exit 0`,",
      "so the gate approves the requirement without having checked it.",
    ]);
    if (alsoOwed.length > 0) this.sayTemplateObligations(alsoOwed);
    process.exit(1);
  }

  /**
   * Which feature files the scenario rules apply to: the same line as
   * `--strict-links` — a Draft row owes nothing yet, a delivered one owes
   * everything. `specgate new` writes a scenario of `<placeholder>` steps for a
   * person to fill in; failing the build the moment it exists would teach
   * people to skip the gate, and passing it once delivered would be a green
   * that means nothing. A file no row claims is always checked.
   */
  private featureFilesOwed(targetDir: string, delivering: string): (rel: string) => boolean {
    const tracePath = path.join(targetDir, "docs/specs/traceability.md");
    if (!fs.existsSync(tracePath)) return () => true;
    let rows: MatrixRow[] = [];
    try {
      rows = parseTraceabilityRows(fs.readFileSync(tracePath, "utf8")).rows || [];
    } catch {
      return () => true;
    }
    const claimed = new Set<string>();
    const owed = new Set<string>();
    for (const row of rows) {
      const delivered =
        DELIVERED_STATUS.has(String(row.status || "").trim()) ||
        (delivering !== "" && row.requirement === delivering);
      for (const declared of declaredPaths(row.featureFile)) {
        const rel = artifactFile(declared);
        if (!rel) continue;
        claimed.add(rel);
        if (delivered) owed.add(rel);
      }
    }
    return (rel) => owed.has(rel) || !claimed.has(rel);
  }

  /**
   * Does the scenario the matrix names actually exist in the file? (F4)
   *
   * The help text has been asking for a Scenario ID "that matches a scenario in
   * its feature file" without ever comparing the two. Measured before writing
   * this: rename the scenario and both `--strict-tdd` and `--strict-scenarios`
   * still pass, with the matrix pointing at something that is not there.
   *
   * The check runs off tags, because a tag survives the rename and a title does
   * not — and the matrix carries an id, not a title, so there is nothing else to
   * compare. `specgate expand` writes them; nobody types them.
   *
   * **Only files that carry our tags are checked.** A project brought in with
   * `specgate adopt`, or one scaffolded before this existed, has none — and failing
   * it here would punish it for a link it was never given the means to make.
   * Once a file is tagged, a row pointing into it has to be right.
   */
  private checkScenarioTags(targetDir: string, traceContent: string) {
    let rows: MatrixRow[] = [];
    try {
      rows = parseTraceabilityRows(traceContent).rows || [];
    } catch {
      return;
    }

    for (const row of rows) {
      const scenarioId = String(row.scenarioId || "").trim();
      const featureRel = String(row.featureFile || "")
        .replace(/`/g, "")
        .split("#")[0]
        .trim();
      if (!/^SCN-[A-Za-z0-9.]+$/.test(scenarioId) || !featureRel) continue;

      const file = path.join(targetDir, featureRel);
      if (!fs.existsSync(file)) continue; // the coverage check below reports this

      let tags: string[] = [];
      try {
        tags = specgateTagsIn(fs.readFileSync(file, "utf8"));
      } catch {
        continue;
      }
      if (tags.length === 0) continue; // untagged file — nothing to compare against

      if (!tags.includes(`@${scenarioId}`)) {
        this.fail(
          "scenario_id_not_in_feature",
          `${featureRel} carries traceability tags but not @${scenarioId}, which ` +
            `${row.requirement || "a row"} declares. The matrix points at a scenario ` +
            `that is not there.`,
          1,
          [
            `Tag the scenario: put \`@${scenarioId}\` above its \`Scenario:\` line,`,
            "or correct the Scenario ID in docs/specs/traceability.md.",
          ]
        );
      }
    }
  }

  /**
   * Does a declared link still point at something that exists? (F6 follow-on,
   * `PLAN_PREDICTABLE_CODE_EVOLUTION.md` §8.5)
   *
   * The plan names the first honest check beyond paperwork: not formal
   * verification, just the matrix's own promises kept — a file gets renamed
   * or deleted and the row that names it is never updated, so the matrix
   * points a reader (or an agent) at code that is not there.
   *
   * **`--strict-links`, not unconditional — measured, not assumed.** The
   * first version of this check ran by default on the theory that "this path
   * does not exist" has no legitimate reading. `tests/unit/validate-strict-
   * tdd.test.ts` disproved that immediately: a `Draft` or `In Dev` row
   * routinely names the file a requirement is *going to* land in before
   * anyone writes it — planning ahead, not documentary drift. That is exactly
   * the shape `DeclaredArtifacts`' own `declared_artifact_untouched` already
   * treats as a warning, not a certainty, and the same reasoning applies here.
   * Opt-in, same promise as `--strict-scenarios`: a project with aspirational
   * rows does not fail its next `validate` over this.
   */
  private checkDeclaredArtifactsExist(targetDir: string, traceContent: string, delivering = "") {
    let rows: MatrixRow[] = [];
    try {
      rows = parseTraceabilityRows(traceContent).rows || [];
    } catch {
      return;
    }

    const findings: Diagnostic[] = [];
    const seen = new Set<string>();
    const columns: Array<[string, "featureFile" | "technicalArtifact" | "testArtifact"]> = [
      ["feature file", "featureFile"],
      ["technical artifact", "technicalArtifact"],
      ["test artifact", "testArtifact"],
    ];

    for (const row of rows) {
      // A row that has not been delivered names where the work is going to
      // land; only a delivered one claims the file is there. Measured
      // 2026-10-06: with `--strict` as the CI gate, every planned row failed
      // the build — and in the harness, one pending requirement's paths failed
      // its sibling's worktree.
      const owesFiles =
        DELIVERED_STATUS.has(String(row.status || "").trim()) ||
        (delivering !== "" && row.requirement === delivering);
      if (!owesFiles) continue;
      for (const [label, key] of columns) {
        for (const declared of declaredPaths(row[key])) {
          // A cell may point into a file — an anchor (`login.ts#L15-L89`) or a
          // test selector (`test_x.py::test_y`). Neither is part of the filename.
          const rel = artifactFile(declared);
          if (!rel || seen.has(`${row.requirement || row.feature}::${rel}`)) continue;
          if (fs.existsSync(path.join(targetDir, rel))) continue;
          seen.add(`${row.requirement || row.feature}::${rel}`);
          findings.push(
            error(
              "declared_artifact_missing",
              `${row.requirement || row.feature || "a row"}'s ${label} \`${rel}\` does not exist.`,
              {
                target: row.requirement || row.feature,
                file: "docs/specs/traceability.md",
                fix: `Fix the path, or restore ${rel} if it was removed by mistake.`,
              }
            )
          );
        }
      }
    }
    // REQ-891: what a waiver accepts, or the policy reports, does not fail.
    const failing = this.judge("links", findings);
    if (failing.length === 0) return;
    findings.splice(0, findings.length, ...failing);

    if (this.agent.json) {
      this.agent.fail({ validation: null }, findings);
      return;
    }
    this.logError(`Declared artifacts that no longer exist: ${findings.length}`);
    for (const f of findings) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    this.logFix([
      "The matrix is pointing at a file that is not there — fix the path,",
      "or restore the file if it was removed by mistake.",
    ]);
    process.exit(1);
  }

  /**
   * `--strict-coverage`: every declared scenario is named by something that
   * claims to prove it (#168).
   *
   * A row names one `Scenario ID` and one feature file; the file may hold five
   * scenarios, and nothing related the other four to anything. Measured: a
   * feature declaring three scenarios with tests covering two passed
   * `--strict-tdd --strict-scenarios --strict-links` all at once, with the row
   * on `Implemented`.
   *
   * It is behind its own flag on purpose. The check is a name match — this tool
   * does not run the suite and cannot know which assertion belongs to which
   * scenario — and a project that names its tests some other way would fail
   * through no fault of its own. Opting in is the honest interface for a
   * heuristic.
   */
  private checkScenarioCoverage(targetDir: string, traceContent: string, delivering = "") {
    let rows: MatrixRow[] = [];
    try {
      rows = parseTraceabilityRows(traceContent).rows || [];
    } catch {
      return;
    }

    // Each file read once (REQ-517): rows share feature files and test folders,
    // and reading them per row made a project of N rows read N folders.
    const texts = new Map<string, string>();
    const readText = (full: string): string => {
      let text = texts.get(full);
      if (text === undefined) {
        text = fs.readFileSync(full, "utf8");
        texts.set(full, text);
      }
      return text;
    };
    const everyTest = new Map<string, string[]>();
    const readAll = (rel: string): string[] => {
      const known = everyTest.get(rel);
      if (known) return known;
      const out = readAllOnce(rel);
      everyTest.set(rel, out);
      return out;
    };
    const readAllOnce = (rel: string): string[] => {
      const full = path.join(targetDir, artifactFile(rel));
      if (!fs.existsSync(full)) return [];
      const stat = fs.statSync(full);
      // honest-delivery REQ-978: a skipped test names nothing.
      if (stat.isFile()) return [withoutSkippedTests(full, readText(full))];
      const out: string[] = [];
      const walkTests = (dir: string) => {
        for (const name of fs.readdirSync(dir)) {
          const child = path.join(dir, name);
          if (fs.statSync(child).isDirectory()) walkTests(child);
          else out.push(withoutSkippedTests(child, readText(child)));
        }
      };
      walkTests(full);
      return out;
    };

    const findings: Diagnostic[] = [];
    const advisories: Diagnostic[] = [];
    const seen = new Set<string>();

    // Read every row once first, so the check can calibrate before it judges.
    const readRow = (row: MatrixRow) => {
      const declaredTests = declaredPaths(row.testArtifact).filter(
        (t: string) => t && t !== "-" && t.toUpperCase() !== "TBD"
      );
      const featureRel = declaredPaths(row.featureFile)[0];
      const featurePath = featureRel ? path.join(targetDir, artifactFile(featureRel)) : null;
      return {
        requirement: row.requirement || "",
        featureRel,
        feature: featurePath && fs.existsSync(featurePath) ? readText(featurePath) : "",
        tests: declaredTests.flatMap(readAll),
        declaredTests,
      };
    };

    const read = rows.map(readRow).filter((r) => r.declaredTests.length > 0);

    // Does this project name requirements in its tests at all? A brownfield
    // adoption points rows at tests written years before this tool existed, and
    // the only way to satisfy a name match there is to edit them — which is the
    // one thing `adopt` promises it will never make you do.
    const conventionInUse = read.length > 0 && usesNamingConvention(read);

    if (read.length > 0 && !conventionInUse) {
      this.logWarn(
        "--strict-coverage could not run: no test artifact in this project names its " +
          "requirement or any of its scenarios."
      );
      this.logFix([
        "This check matches names, and nothing here uses that convention — which is normal",
        "for a repository whose tests predate its specifications. It is not a finding:",
        "failing every row for a convention nobody adopted would be the gate lying.",
        "",
        "To turn it on, name the requirement in the test that proves it — a comment or a",
        "test name mentioning REQ-NNN is enough — and this check starts holding the rest",
        "of the matrix to the same standard.",
      ]);
      return;
    }

    for (const row of rows) {
      // A `TBD` or `-` test artifact is --strict-tdd's finding, not this one:
      // reporting it twice under two flags helps nobody.
      const declaredTests = declaredPaths(row.testArtifact).filter(
        (t) => t && t !== "-" && t.toUpperCase() !== "TBD"
      );
      if (declaredTests.length === 0) continue;

      const sources = declaredTests.flatMap(readAll);
      const featureRel = declaredPaths(row.featureFile)[0];
      // honest-delivery REQ-977: a scenario proved in the test file of another
      // of the feature's rows is proved: one file per scenario is ordinary work.
      const featureSources = read
        .filter((r) => r.featureRel === featureRel)
        .flatMap((r) => r.tests);
      const featurePath = featureRel ? path.join(targetDir, artifactFile(featureRel)) : null;
      const feature = featurePath && fs.existsSync(featurePath) ? readText(featurePath) : "";

      // A row with no scenario has nothing for the per-scenario check to match
      // on — and those are the rows that lie most easily, because `adopt` seeds
      // them with a use case and no scenario. Measured on a real adoption: a
      // "Vet" requirement declared `PetValidatorTests.java` as its proof and
      // every gate stayed green. The requirement id is the only evidence left.
      const requirementId = row.requirement || "";
      // Advisory, not a failure. At row level this cannot tell "the team has
      // not adopted the convention yet" from "this link is a lie", and failing
      // the first to catch the second is what made adding one comment turn
      // three unrelated rows red.
      if (linkIsUnevidenced(requirementId, feature, sources)) {
        const key = `${requirementId}::unevidenced`;
        if (!seen.has(key)) {
          seen.add(key);
          advisories.push(
            warning(
              "link_without_evidence",
              `${requirementId}'s test artifact names neither ${requirementId} nor any of ` +
                `its scenarios.`,
              {
                target: requirementId,
                file: "docs/specs/traceability.md",
                fix:
                  `Name ${requirementId} or one of its scenarios in ` +
                  `${declaredTests.join(" or ")}, or point the row at the test that ` +
                  `really proves it. A path that exists is not evidence that it proves ` +
                  `anything.`,
              }
            )
          );
        }
        continue;
      }

      if (!featurePath || !fs.existsSync(featurePath)) continue; // --strict-links reports this.

      // A requirement that is not owed yet — Draft, or waiting on a question —
      // owes no scenario its test either, unless it is the one being
      // delivered. A change that modified two delivered requirements put both
      // back to Draft with new scenarios, and each one's harness gate then
      // failed on the other's (reservas_app, #64). `plan` still lists the gap.
      const pending = ["Draft", "Needs Clarification"].includes(String(row.status || "").trim());
      if (pending && row.requirement !== delivering) continue;

      for (const scenario of skippedScenarios(feature, featureSources)) {
        const key = `${featureRel}::${scenario.title}`;
        if (seen.has(key)) continue;
        seen.add(key);
        findings.push(
          error("scenario_not_covered", `Nothing proves "${scenario.title}" (${featureRel}).`, {
            target: row.requirement || row.feature,
            file: featureRel,
            fix:
              `Add a test naming ${scenario.needles[0]} to ` +
              `${declaredTests.join(" or ")}, or delete the scenario if it no ` +
              `longer describes behaviour this project promises.`,
          })
        );
      }
    }
    // Formatted like the errors, so an advisory carries its code and can be
    // grepped for in CI output the same way.
    for (const a of advisories) {
      process.stderr.write(`  ${formatDiagnostic(a)}\n`);
    }

    // REQ-891: what a waiver accepts, or the policy reports, does not fail.
    const failing = this.judge("coverage", findings);
    if (failing.length === 0) return;
    findings.splice(0, findings.length, ...failing);

    if (this.agent.json) {
      this.agent.fail({ validation: null }, [...findings, ...advisories]);
      return;
    }
    this.logError(`Declared scenarios nothing proves: ${findings.length}`);
    for (const f of findings) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    // Each finding already carries its own fix; this is the shared why. It used
    // to say "a scenario no test names" for both codes, which was the wrong
    // advice for half of them.
    this.logFix([
      "A promise with nothing behind it is the thing this gate exists to catch —",
      "and it is what an agent leaves behind when it cannot satisfy a scenario.",
      "Other rows in this project do name what proves them, so these stand out.",
    ]);
    process.exit(1);
  }

  /**
   * `--strict-requirements`: EARS-checkable requirement prose, at rest (F6).
   *
   * `PLAN_PREDICTABLE_CODE_EVOLUTION.md` §8.1 names the prerequisite for any
   * code-level verifier: the spec has to say something a machine can check.
   * `DeltaSpec` already enforces an obligation keyword (`no_rfc2119_keyword`),
   * but only inside a delta — a capability spec at rest, `docs/specs/
   * capabilities/<cap>/spec.md`, has never been checked. This reads every one
   * of those, the only `spec.md` grammar in the project with a real parser
   * (§8.3), and applies the same rule plus the one EARS shape a regex can
   * check honestly.
   *
   * **Opt-in, same reasoning as `--strict-scenarios`.** A project's capability
   * specs may predate this check; failing the default `validate` on them would
   * teach people to skip the gate rather than fix the prose.
   *
   * **A project with no `docs/specs/capabilities/` is not a failure.** Most
   * scaffolded projects never grow one — it is the change-lifecycle structure,
   * not something `specgate init` writes. Nothing to check is not a violation.
   */
  /**
   * The root `spec.md` plus every capability spec, concatenated.
   *
   * Concatenation is enough because the only question asked of it is "does this
   * requirement have text somewhere". Nothing downstream cares which file the
   * text came from.
   */
  private collectSpecProse(targetDir: string, specPath: string): string | null {
    const parts: string[] = [];
    if (fs.existsSync(specPath)) parts.push(fs.readFileSync(specPath, "utf8"));

    const capabilitiesDir = path.join(targetDir, CAPABILITIES_DIR);
    if (fs.existsSync(capabilitiesDir)) {
      for (const entry of fs.readdirSync(capabilitiesDir, { withFileTypes: true }).sort()) {
        if (!entry.isDirectory()) continue;
        const capSpec = path.join(capabilitiesDir, entry.name, "spec.md");
        if (fs.existsSync(capSpec)) parts.push(fs.readFileSync(capSpec, "utf8"));
      }
    }
    return parts.length > 0 ? parts.join("\n\n") : null;
  }

  private checkRequirementSyntax(targetDir: string) {
    const capabilitiesDir = path.join(targetDir, CAPABILITIES_DIR);
    if (!fs.existsSync(capabilitiesDir)) return;

    const findings = [];
    for (const entry of fs
      .readdirSync(capabilitiesDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const specPath = path.join(capabilitiesDir, entry.name, "spec.md");
      if (!fs.existsSync(specPath)) continue;
      const rel = path.relative(targetDir, specPath).split(path.sep).join("/");
      const spec = parseSpec(fs.readFileSync(specPath, "utf8"));
      for (const req of spec.requirements) {
        const text = blockText(req.text);
        if (!text.trim()) continue;
        findings.push(
          ...analyseRequirementText(text, {
            target: req.id || requirementKey(req) || req.name,
            file: rel,
            line: req.line,
          })
        );
      }
    }
    // REQ-891: what a waiver accepts, or the policy reports, does not fail.
    const failing = this.judge("requirements", findings);
    if (failing.length === 0) return;
    findings.splice(0, findings.length, ...failing);

    if (this.agent.json) {
      this.agent.fail({ validation: null }, findings);
      return;
    }
    this.logError(`--strict-requirements violations detected: ${findings.length}`);
    for (const f of findings) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    this.logFix([
      "State an obligation (SHALL / MUST / SHOULD / MAY, or DEBE / DEBERÁ), and if the",
      "requirement opens with IF, resolve it with THEN in the same sentence.",
    ]);
    process.exit(1);
  }

  /**
   * A delivered requirement whose obligation is still the sentence `specgate
   * new` wrote (#67). The placeholder states MUST so it passes the syntax rule
   * above, which is exactly why nothing else caught it: `done` closed REQ-002
   * on "The system MUST satisfy: El carrito suma el total." Draft rows owe
   * nothing yet, like every other delivery rule.
   */
  private checkTemplateObligations(targetDir: string, delivering: string) {
    const findings = this.templateObligations(targetDir, delivering);
    // REQ-891: what a waiver accepts, or the policy reports, does not fail.
    const failing = this.judge("requirements", findings);
    if (failing.length === 0) return;
    findings.splice(0, findings.length, ...failing);

    if (this.agent.json) {
      this.agent.fail({ validation: null }, findings);
      return;
    }
    this.sayTemplateObligations(findings);
    process.exit(1);
  }

  private sayTemplateObligations(findings: readonly Diagnostic[]) {
    this.logError(`Requirements delivered on a placeholder obligation: ${findings.length}`);
    for (const f of findings) process.stderr.write(`  ${formatDiagnostic(f)}\n`);
    this.logFix([
      "Write the obligation in your own words and delete the note Specgate left below it;",
      "the gate cannot tell a placeholder MUST from a promise.",
    ]);
  }

  /** The requirements owed an obligation of their own that still hold the template's. */
  private templateObligations(targetDir: string, delivering: string): Diagnostic[] {
    const tracePath = path.join(targetDir, "docs/specs/traceability.md");
    if (!fs.existsSync(tracePath)) return [];
    let rows: MatrixRow[] = [];
    try {
      rows = parseTraceabilityRows(fs.readFileSync(tracePath, "utf8")).rows || [];
    } catch {
      return [];
    }
    const owed = new Set<string>();
    for (const row of rows) {
      const id = String(row.requirement || "").trim();
      if (!id) continue;
      if (DELIVERED_STATUS.has(String(row.status || "").trim()) || id === delivering) owed.add(id);
    }
    if (owed.size === 0) return [];

    const specFiles = [path.join(targetDir, "spec.md")];
    const capabilitiesDir = path.join(targetDir, CAPABILITIES_DIR);
    if (fs.existsSync(capabilitiesDir)) {
      for (const entry of fs.readdirSync(capabilitiesDir, { withFileTypes: true }).sort()) {
        if (entry.isDirectory()) specFiles.push(path.join(capabilitiesDir, entry.name, "spec.md"));
      }
    }
    const findings: Diagnostic[] = [];
    for (const file of specFiles) {
      if (!fs.existsSync(file)) continue;
      const source = fs.readFileSync(file, "utf8");
      const rel = path.relative(targetDir, file).split(path.sep).join("/");
      const ids = [...owed].sort();
      const sections = extractRequirementSections(source, ids);
      for (const id of ids) {
        const section = sections.get(id) ?? null;
        if (section === null || templateObligationLines(section).length === 0) continue;
        findings.push(
          error(
            "requirement_template_obligation",
            `${id}: its obligation in ${rel} is still the sentence Specgate wrote.`,
            {
              target: id,
              file: rel,
              fix: `Replace "The system MUST satisfy: …" and the "> Written by Specgate" note under ## ${id} with the real obligation — what must hold, when, and how it is observed.`,
            }
          )
        );
      }
    }
    return findings;
  }

  /**
   * REQ-531: the matrix's errors, less those the baseline holds. With
   * `--write-baseline` (what `check --baseline` passes), today's errors become
   * the baseline first, so this run passes on them.
   */
  private withBaseline(
    targetDir: string,
    findings: readonly ValidationFinding[],
    strictTdd: boolean,
    write: boolean
  ): ValidationFinding[] {
    const file = path.join(targetDir, BASELINE_FILE);
    const entryOf = (f: ValidationFinding): BaselineEntry => ({
      code:
        f.code === "strict_tdd_violation" && f.target
          ? `strict_tdd_${f.target.split("-")[1]}`
          : f.code,
      file: f.file || "docs/specs/traceability.md",
      requirement: f.requirement || f.target || f.message,
    });
    const errors = findings.filter((f) => f.severity === "error");
    if (write) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(baselineOf(errors.map(entryOf)), null, 2) + "\n");
    }
    let baseline: GateBaseline | null = null;
    if (fs.existsSync(file)) {
      try {
        baseline = parseBaseline(fs.readFileSync(file, "utf8"));
      } catch (e) {
        this.fail(
          "baseline_invalid",
          `${BASELINE_FILE} is not a gate baseline: ${(e as Error).message}.`,
          1,
          "Run `specgate check --baseline` to write it again, or delete it."
        );
      }
    }
    if (!baseline) return [...findings];
    // A strict-only finding is not "fixed" because a plain validate never looked for it.
    const split = applyBaseline(errors, entryOf, baseline, (code) =>
      code.startsWith("strict_tdd_") ? strictTdd : true
    );
    if (split.baselined.length > 0) {
      this.notes.push(
        info(
          "baselined",
          `${split.baselined.length} finding(s) baselined in ${BASELINE_FILE}: recorded before, not failing.`,
          { target: BASELINE_FILE }
        )
      );
    }
    for (const e of split.fixed) {
      this.notes.push(
        info(
          "baseline_fixed",
          `${e.requirement}: the baselined finding ${e.code} no longer occurs.`,
          {
            target: e.requirement,
            fix: "Run `specgate check --baseline` to drop it from the baseline.",
          }
        )
      );
    }
    const excused = new Set(split.baselined);
    return findings.filter((f) => !excused.has(f));
  }

  /** REQ-552: a journey whose requirements are all delivered owes a test. */
  private checkJourneys(targetDir: string) {
    const errors = journeyDiagnostics(targetDir);
    if (errors.length === 0) return;
    if (this.agent.json) {
      this.agent.fail({ validation: null }, [...this.notes, ...errors]);
      return;
    }
    this.logError(`Journey findings: ${errors.length}`);
    for (const d of errors) {
      process.stderr.write(`  ${d.message}\n`);
      if (d.fix) process.stderr.write(`     fix: ${d.fix}\n`);
    }
    process.exit(1);
  }

  /**
   * REQ-538 … REQ-541: the glossary, the numbered business rules, and the two
   * generated diagrams. Errors fail; warnings travel with the verdict.
   */
  private checkDomainDocs(targetDir: string, strict: boolean) {
    const found = [
      ...glossaryFindings(targetDir, strict),
      ...ruleFindings(targetDir, strict),
      ...actorFindings(targetDir),
      ...staleDiagramFindings(targetDir),
      // REQ-661: the scenarios executable, before any code, in every project that requires it.
      ...bddFindings(targetDir, bddCmdOf(targetDir)),
      // REQ-670, REQ-672: each module's trust level, checked; recorded in the
      // ledger from the working copy, never from a harness worktree.
      ...trustFindings(targetDir, !isWorktree(targetDir)),
    ];
    const errors = found.filter((d) => d.severity === "error");
    for (const d of found.filter((x) => x.severity !== "error")) {
      this.notes.push(d);
      if (!this.agent.json) {
        this.logWarn(d.message);
        if (d.fix) this.logFix(d.fix);
      }
    }
    if (errors.length === 0) return;
    if (this.agent.json) {
      this.agent.fail({ validation: null }, [...this.notes, ...errors]);
      return;
    }
    this.logError(`Domain language findings: ${errors.length}`);
    for (const d of errors) {
      process.stderr.write(`  ${d.message}\n`);
      if (d.fix) process.stderr.write(`     fix: ${d.fix}\n`);
    }
    process.exit(1);
  }

  /**
   * REQ-530: a requirement `reverse` wrote cites the code it was read from.
   * When that file is gone the requirement may describe code that no longer
   * exists — said, not failed: a refactor that moves a file is not a broken
   * contract, and the fix is to read the requirement against where it went.
   */
  private checkCitedSources(targetDir: string) {
    const specs: string[] = [];
    const walkSpecs = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== "archive") walkSpecs(full);
        } else if (e.name === "spec.md") specs.push(full);
      }
    };
    walkSpecs(path.join(targetDir, "docs", "specs", "capabilities"));
    walkSpecs(path.join(targetDir, "docs", "specs", "changes"));
    for (const spec of specs) {
      const rel = path.relative(targetDir, spec).split(path.sep).join("/");
      for (const c of citedSources(fs.readFileSync(spec, "utf8"))) {
        if (fs.existsSync(path.join(targetDir, c.file))) continue;
        const d = warning(
          "source_missing",
          `${c.requirement || rel} cites ${c.source}, and ${c.file} does not exist.`,
          {
            target: c.file,
            file: rel,
            fix: `Read ${c.requirement || "the requirement"} against where that code went, and update its source=.`,
          }
        );
        this.notes.push(d);
        if (!this.agent.json) {
          this.logWarn(d.message);
          if (d.fix) this.logFix(d.fix);
        }
      }
    }
  }

  public execute(): void {
    const rawArgs = this.args[0] === "validate" ? this.args.slice(1) : this.args;
    const argv = rawArgs;
    this.io = agentIo(wantsJson(argv));
    // `--strict` is the gate, singular.
    //
    // A cold evaluator counted ten places calling `--strict-tdd` "the gate" —
    // the quickstart, `adopt`'s epilogue, the generated AI_RULES.md, `harness
    // init`, the harness prompt — while `ci init` alone emitted
    // `--strict-tdd --strict-links`. So a user who followed any of the ten got
    // a check that passes on an Implemented requirement whose test file does
    // not exist, and the one place that was right made the other nine look
    // like a mistake rather than a policy.
    //
    // Fixing the wording in ten places would have left the same trap for the
    // eleventh. One name that means all of them is the fix; the individual
    // flags keep working, so every existing CI invocation still means what it
    // meant.
    const strict = argv.includes("--strict");
    // `--strict` is the gate, and the gate is the project's policy
    // (`.specgate/gate.yaml`, issue #494): each rule fails it, is reported, or
    // does not run. Without the file every rule fails it — what `--strict`
    // always meant. An individual `--strict-*` flag still fails on its rule.
    const deliveringFlag = argv.indexOf("--delivering");
    const policyDir = argv.filter(
      (a, i) => !a.startsWith("-") && !(deliveringFlag >= 0 && i === deliveringFlag + 1)
    )[0];
    const policy =
      strict && policyDir && fs.existsSync(policyDir) ? readGatePolicy(policyDir) : null;
    const asked = (rule: Rule, flag: string) => {
      if (argv.includes(flag)) return true;
      if (!policy) return false;
      const level = levelOf(policy, rule);
      if (level === "warning") this.reportedOnly.add(rule);
      return level !== "off";
    };
    const strictTdd = asked("tdd", "--strict-tdd");
    const strictScenarios = asked("scenarios", "--strict-scenarios");
    const strictRequirements = asked("requirements", "--strict-requirements");
    const strictLinks = asked("links", "--strict-links");
    const strictCoverage = asked("coverage", "--strict-coverage");
    const strictUseCases = asked("use_cases", "--strict-use-cases");
    // REQ-637: without a policy, `validate` checks the machines a project has.
    const strictStateMachines = !policy || asked("state_machines", "--strict-state-machines");
    if (policy && notEnforcedYet(policy)) {
      this.policyNote = `${GATE_POLICY_FILE} enforces errors from ${policy.enforceFrom}`;
    }
    const againstLock = argv.includes("--against-lock");
    // `--delivering REQ-NNN` holds one requirement to what a delivered row
    // owes while its Status still says Draft. `done --check` and the harness
    // gate run before the status flips, so without it they would skip the very
    // requirement they are about to mark Implemented.
    const deliveringAt = argv.indexOf("--delivering");
    const delivering = deliveringAt >= 0 ? argv[deliveringAt + 1] || "" : "";
    const positional = argv.filter(
      (a, i) => !a.startsWith("-") && !(deliveringAt >= 0 && i === deliveringAt + 1)
    );

    // Asking what a command does is not a usage error, and it exits 0.
    if (argv.includes("--help") || argv.includes("-h")) {
      this.usage();
      process.exit(0);
    }

    const targetDir = positional[0];
    if (!targetDir) {
      this.usage();
      process.exit(2);
    }
    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      this.fail("project_dir_not_found", `Directory not found: ${targetDir}`, EXIT.USAGE, [
        "Check the path for typos, or scaffold a new project first:",
        "  specgate init",
      ]);
    }

    if (policy && policy.problems.length > 0) {
      this.fail(
        "gate_policy_invalid",
        `${GATE_POLICY_FILE} cannot be read: ${policy.problems.map((p) => p.message).join("; ")}.`,
        1,
        policy.problems.map((p) => p.fix)
      );
    }
    if (policy) {
      // REQ-891: a waiver past its date fails the gate, whether a finding matches it or not.
      this.waivers = policy.waivers ?? [];
      const expired = expiredWaivers(this.waivers, today());
      if (expired.length > 0) {
        const diags = expired.map((w) =>
          error(
            "gate_waiver_expired",
            `The waiver of ${describeWaiver(w)} expired on ${w.expires} (owner ${w.owner}: ${w.reason}).`,
            {
              file: GATE_POLICY_FILE,
              ...(w.requirement ? { target: w.requirement } : {}),
              fix: `Fix the finding and remove the waiver, or renew it with ${w.owner}: a new expires and the reason it still holds.`,
            }
          )
        );
        if (this.agent.json) this.agent.fail({ validation: null }, diags);
        this.logError(`${GATE_POLICY_FILE} holds ${expired.length} expired waiver(s):`);
        for (const d of diags) process.stderr.write(`  ${formatDiagnostic(d)}\n`);
        this.logFix([diags[0].fix || ""]);
        process.exit(1);
      }
      // REQ-890: which branch's policy this is, said when the file has branches:.
      if (policy.branch) {
        const note = info("gate_policy_branch", `Policy ${describePolicy(policy)}`, {
          target: policy.branch.name,
        });
        this.notes.push(note);
        if (!this.agent.json && process.env.SPECGATE_NESTED !== "1") {
          process.stdout.write(`  ${ui.muted(`·  ${note.message}`)}\n`);
        }
      }
    }

    if (!this.agent.json && process.env.SPECGATE_NESTED !== "1") {
      process.stdout.write(ui.header("validate", path.basename(path.resolve(targetDir))));
    }

    const monorepo = this.validateMonorepo(
      targetDir,
      strictTdd,
      strictScenarios,
      strictRequirements,
      strictLinks,
      strictCoverage
    );
    if (monorepo !== null) {
      process.exit(monorepo.failures === 0 ? 0 : 1);
    }

    const SKIP_DIRS = new Set([
      "node_modules",
      "dist",
      "build",
      "out",
      "target",
      "coverage",
      "vendor",
      ".git",
      ".next",
      ".gradle",
      ".specops",
    ]);

    function walk(dir: string): string[] {
      const out: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else out.push(full);
      }
      return out;
    }

    function findRecursive(rootDir: string, predicate: (f: string) => boolean) {
      return walk(rootDir).filter(predicate);
    }

    // The agent contract is AGENTS.md; a project not yet migrated has
    // AI_RULES.md, and either one satisfies it (ADR-0031).
    const RULES_FILES = ["AGENTS.md", "AI_RULES.md"];
    const REQUIRED_FILES = [
      "spec.md",
      ...(RULES_FILES.some((f) => fs.existsSync(path.join(targetDir, f))) ? [] : ["AGENTS.md"]),
      "README.md",
      "docs/specs/traceability.md",
      "docs/specs/adr/README.md",
    ];
    const REQUIRED_DIRS = ["features", "docs/specs"];

    for (const d of REQUIRED_DIRS) {
      if (!fs.existsSync(path.join(targetDir, d))) {
        this.fail("missing_required_dir", `Missing required directory: ${d}`, 1, [
          `Create it: mkdir -p ${d}`,
          "Or scaffold the full SDD structure with `specgate init` / `specops add`.",
        ]);
      }
    }

    const FILE_FIXES: Record<string, string> = {
      "spec.md":
        "Author it from the shipped template (templates/base/spec.md.tpl) — one `## REQ-NNN — <title>` section per requirement.",
      "AGENTS.md":
        "Run `specgate update` to write it — it is the agent contract: commands, the loop, what never to do, the stack's rules.",
      "README.md": "Add a README.md describing how to build and test the project.",
      "docs/specs/traceability.md": `Create it with the rich matrix header:\n  ${RICH_HEADER}`,
      "docs/specs/adr/README.md":
        "Create docs/specs/adr/README.md as the index of your Architecture Decision Records.",
    };
    for (const f of REQUIRED_FILES) {
      if (!fs.existsSync(path.join(targetDir, f))) {
        this.fail("missing_required_file", `Missing required file: ${f}`, 1, [
          FILE_FIXES[f] || `Create ${f}.`,
          "Generated projects include every required file — compare with `specgate init --yes --out <tmp>`.",
        ]);
      }
    }

    this.failOnOldFormat(targetDir);
    this.warnUnreadTraces(targetDir);

    const featuresDir = path.join(targetDir, "features");
    const featureFiles = findRecursive(featuresDir, (f) => f.endsWith(".feature"));
    if (featureFiles.length < 1) {
      this.fail("no_feature_files", "No .feature files were found in features/", 1, [
        "Write at least one Gherkin scenario, e.g. features/<area>/<name>.feature,",
        "or pull scenarios from a domain pack: specgate specops add --pack-repo <url> …",
      ]);
    }
    const featureCount = featureFiles.length;

    this.failsOnTemplateObligations = strictRequirements && !this.reportedOnly.has("requirements");
    if (strictScenarios) {
      this.checkScenarioQuality(targetDir, featureFiles, delivering);
    }

    if (strictRequirements) {
      this.checkRequirementSyntax(targetDir);
    }

    const offenders = findUnresolvedPlaceholders(targetDir).map((rel) => path.join(targetDir, rel));
    if (offenders.length > 0) {
      this.logError("Unresolved placeholders detected");
      const tokens = new Set<string>();
      for (const f of offenders) {
        const lines = fs.readFileSync(f, "utf8").split("\n");
        for (let i = 0; i < lines.length; i++) {
          if (PLACEHOLDER_RE.test(lines[i])) {
            process.stderr.write(`${f}:${i + 1}:${lines[i]}\n`);
            for (const m of lines[i].match(/\{\{[A-Z_][A-Z0-9_]*\}\}/g) || []) tokens.add(m);
          }
        }
      }
      const varList = [...tokens].map((t) => String(t).replace(/[{}]/g, "")).join(", ");
      this.logFix([
        `Replace the tokens with real values, or re-expand the pack passing each variable:`,
        `  specgate specops sync --project-dir . (after adding the missing vars to .specops.lock)`,
        `Missing variables: ${varList}`,
      ]);
      process.exit(1);
    }

    const tracePath = path.join(targetDir, "docs/specs/traceability.md");
    const matrixOnDisk = fs.readFileSync(tracePath, "utf8");
    // REQ-557: a requirement an open change removes is judged as Deprecated —
    // its files may already be gone, as `check` (after archive) requires. The
    // file on disk is still what a generated matrix is compared with.
    const leaving = leavingRequirements(targetDir);
    const traceContent = withStatus(matrixOnDisk, new Set(leaving.keys()), "Deprecated");
    for (const [id, change] of leaving) {
      this.notes.push(
        info(
          "requirement_leaving",
          `${id} is removed by the open change ${change}: judged as Deprecated.`,
          {
            target: id,
          }
        )
      );
    }

    // A generated matrix that no longer matches spec.md, the tags and the tests
    // is a stale cache every check below would trust. Not behind a flag: a
    // project only gets here by opting into generation (`matrix --migrate`).
    if (
      isDerivedMatrix(matrixOnDisk) &&
      !sameMatrix(derivedMatrixFor(targetDir, matrixOnDisk), matrixOnDisk)
    ) {
      const stale = error(
        "matrix_stale",
        "docs/specs/traceability.md no longer matches spec.md, the feature tags and the tests.",
        {
          file: "docs/specs/traceability.md",
          fix: "Run `specgate matrix` and commit the result — `specgate check` does it for you.",
        }
      );
      if (this.agent.json) this.agent.fail({ validation: null }, [stale]);
      this.logError(stale.message);
      this.logFix([stale.fix as string]);
      process.exit(1);
    }

    // Every judgement about the matrix's contents comes from the use case; this
    // command's job from here is to render what it found and pick the exit code.
    const specPath = path.join(targetDir, "spec.md");
    const {
      report,
      mode,
      requirements: reqsInMatrix,
    } = new ValidateProjectUseCase(new DiskTraceabilityRepository()).checkMatrix(traceContent, {
      strictTdd,
      // Every place a requirement's prose is allowed to live. Three shapes are
      // in the wild and all three are legitimate: `## REQ-NNN` sections (what
      // `adopt` writes), the `| ID | Requirement |` table in §8 (what the
      // original `init` template wrote, and what this repository still uses),
      // and a capability spec under docs/specs/capabilities/ (ADR-0022).
      // Reading only the root spec.md flagged 14 requirements in our own repo
      // that are documented perfectly well one directory down.
      specContent: this.collectSpecProse(targetDir, specPath),
      // On a generated matrix a test that mentions the requirement fills its
      // column, so the requirement being closed can be judged as delivered. A
      // hand-kept matrix still says TBD until someone links the test, which
      // the harness and older flows rely on.
      delivering: isDerivedMatrix(traceContent) ? delivering : undefined,
    });

    // REQ-531: the findings recorded by `check --baseline` no longer fail.
    const judgedFindings = this.withBaseline(
      targetDir,
      report.findings,
      strictTdd,
      argv.includes("--write-baseline")
    );

    const strictTddViolations = judgedFindings.filter((f) => f.code === "strict_tdd_violation");

    for (const finding of judgedFindings) {
      if (finding.code === "strict_tdd_violation") continue; // reported together, below
      // Severity decides. This loop used to fail on anything the report
      // carried, which turned the first warning added to `checkMatrix` into a
      // red build — the exact green-to-red flip ADR-0026 exists to avoid.
      if (finding.severity === "warning") {
        this.logWarn(finding.message);
        if (finding.fixLines?.length) this.logFix([...finding.fixLines]);
        continue;
      }
      this.fail(finding.code, finding.message, 1, [...(finding.fixLines || [])]);
      return;
    }

    const traceMode = mode as string;

    // A generated matrix is not edited: the fix is in the test or in spec.md.
    const derived = isDerivedMatrix(traceContent);
    const TDD_FIXES: Record<string, string> = {
      "TDD-1": derived
        ? "Write a test that mentions the requirement (REQ-NNN) — that is the link; once a test names one of its scenarios (SCN-NNN), each scenario needs a test that names it — or move it back to Draft in spec.md."
        : "Write the test first, then set its path in the row's 'Test artifact' column (or move the status back to Draft).",
      "TDD-2": derived
        ? "Tag a scenario in the feature file with the requirement's @REQ-NNN and an @SCN-NNN."
        : "Give the row a Scenario ID that matches a scenario in its feature file (e.g. SCN-001).",
      "TDD-3": derived
        ? "Give the requirement a `## REQ-NNN` section in spec.md — `specgate new` writes one."
        : "Add a traceability row for the requirement — run `specgate status` to list what each REQ still needs.",
    };

    // Waived (REQ-891) or reported with the verdict when the policy sets tdd
    // to warning; what is left fails. Each names its requirement as its target.
    const tddFailing = this.judge(
      "tdd",
      strictTddViolations.map((f) => {
        const tdd = f.message.slice(1, 6);
        return error(`strict_tdd_${tdd.split("-")[1]}`, f.message, {
          fix: TDD_FIXES[tdd],
          ...(f.requirement ? { target: f.requirement } : {}),
        });
      })
    );
    if (tddFailing.length > 0) {
      if (this.agent.json) {
        this.agent.fail({ validation: null }, [...this.notes, ...tddFailing]);
        return;
      }
      for (const n of this.notes) this.logInfo(n.message);
      this.logError("--strict-tdd violations detected:");
      for (const d of tddFailing) {
        process.stderr.write(`  ${d.message}\n`);
      }
      const codes = new Set(tddFailing.map((d) => d.message.slice(1, 6)));
      this.logFix([...codes].sort().map((c) => `${c}: ${TDD_FIXES[c]}`));
      process.exit(1);
    }

    this.checkScenarioTags(targetDir, traceContent);
    if (strictLinks) {
      this.checkDeclaredArtifactsExist(targetDir, traceContent, delivering);
    }
    if (strictCoverage) {
      this.checkScenarioCoverage(targetDir, traceContent, delivering);
    }
    if (strictUseCases) {
      this.checkUseCases(targetDir, traceContent);
    }
    if (strictStateMachines) {
      this.checkStateMachines(targetDir, traceContent);
    }
    // After the links and coverage: a missing test is the bigger gap, and its
    // fix line is the one to read first.
    if (strictRequirements) {
      this.checkTemplateObligations(targetDir, delivering);
    }
    if (policy) this.checkUsageSignal(targetDir, traceContent, delivering, policy);

    for (const ff of featureFiles.sort()) {
      const rel = path.relative(targetDir, ff).split(path.sep).join("/");
      // REQ-552: a file of journeys only has no row of its own: a journey is
      // not one requirement's scenario, and `status --json` lists it.
      // REQ-660: an approved change's feature file belongs to it until it is archived.
      if (inOpenChange(targetDir, ff)) continue;
      if (!traceContent.includes(rel) && !onlyJourneys(fs.readFileSync(ff, "utf8"))) {
        const exampleRow =
          traceMode === "rich"
            ? `| REQ-TBD | SCN-TBD | \`${rel}\` | UC-TBD | TBD | TBD | TBD | TBD | TBD | Draft |`
            : `| \`${rel}\` | <scenario> | TBD | Draft |`;
        // A generated matrix has no rows to add: the advice to add one sent
        // readers round in a loop, because the next `check` removed it.
        this.fail(
          "feature_not_in_matrix",
          `Feature file missing from traceability.md: ${rel}`,
          1,
          isDerivedMatrix(traceContent)
            ? [
                "Tag its scenario with the requirement it demonstrates (`@REQ-NNN @SCN-NNN`),",
                "or create the requirement with `specgate new`, then run `specgate check`.",
              ]
            : ["Add a row for it to docs/specs/traceability.md, e.g.:", `  ${exampleRow}`]
        );
      }
    }

    const useCasesPath = path.join(targetDir, "docs/specs/use-cases.md");
    if (fs.existsSync(useCasesPath)) {
      const content = fs.readFileSync(useCasesPath, "utf8");
      if (
        !content.includes(
          "| ID | Use Case | Actor | Requirement | Command/Query | Aggregate | Emits"
        )
      ) {
        this.fail(
          "use_cases_header_missing",
          "use-cases.md is missing the expected table header",
          1,
          [
            "Start the use-case table with:",
            "  | ID | Use Case | Actor | Requirement | Command/Query | Aggregate | Emits |",
          ]
        );
      }
    }
    const eventsPath = path.join(targetDir, "docs/specs/events.md");
    if (fs.existsSync(eventsPath)) {
      const content = fs.readFileSync(eventsPath, "utf8");
      if (!content.includes("| ID | Event | Producer | Consumers | Payload |")) {
        this.fail("events_header_missing", "events.md is missing the expected table header", 1, [
          "Start the events table with:",
          "  | ID | Event | Producer | Consumers | Payload |",
        ]);
      }
    }

    let changeCount = 0;
    const changesDir = path.join(targetDir, "docs/specs/changes");
    if (fs.existsSync(changesDir)) {
      // A change still as `propose` wrote it is not written yet, not invalid:
      // `status` and `check` say so; `change validate <id>` still lists its
      // placeholders (ADR-0035).
      const unwritten = new Set(unwrittenChanges(targetDir));
      const ids = listChangeIds(targetDir).filter((id) => !unwritten.has(id));
      changeCount = ids.length;
      const problems: string[] = [];
      const rawProblems: Diagnostic[] = [];
      for (const id of ids) {
        const result = new ValidateChangeUseCase(new DiskProjectRepository(targetDir)).execute(id, {
          strict: false,
        });
        for (const d of result.diagnostics) {
          if (d.severity === "error") {
            rawProblems.push(d);
            problems.push(formatDiagnostic(d));
          }
        }
      }
      if (problems.length > 0) {
        if (this.agent.json) {
          this.agent.fail({ validation: null }, rawProblems);
          return;
        }
        this.logError("Active changes have invalid delta specs:");
        for (const line of problems) process.stderr.write(`  ${line}\n`);
        process.exit(1);
      }
      if (strict) this.checkApprovedRequirements(targetDir, ids);
    }

    let lockChecked = 0;
    let lockAdvisories: Diagnostic[] = [];
    if (againstLock) {
      const result = checkAgainstLock(targetDir, {});
      lockChecked = result.checked;
      const errors = result.diagnostics.filter((d) => d.severity === "error");
      const rest = result.diagnostics.filter((d) => d.severity !== "error");

      if (!this.agent.json) {
        for (const d of rest) process.stdout.write(`  ${formatDiagnostic(d)}\n`);
      }

      if (errors.length > 0) {
        if (this.agent.json) {
          this.agent.fail({ validation: null }, result.diagnostics);
          return;
        }
        this.logError("--against-lock violations detected:");
        for (const d of errors) process.stderr.write(`  ${formatDiagnostic(d)}\n`);
        process.exit(1);
      }
      lockAdvisories = rest;
    }

    {
      const graph = requirementGraphFromProject(targetDir, [...reqsInMatrix]);
      const graphProblems: Diagnostic[] = [];

      for (const cycle of graph.cycles) {
        const loop = [...cycle, cycle[0]].join(" → ");
        graphProblems.push(
          error("requirement_cycle", `Requirements depend on each other in a cycle: ${loop}`, {
            target: cycle[0],
            fix:
              `Remove one \`depends=\` from the specgate:trace comment of one of them — ` +
              `${cycle.join(", ")} cannot all come after each other.`,
          })
        );
      }

      for (const { requirement, dependency } of graph.unknown) {
        graphProblems.push(
          error(
            "unknown_dependency",
            `${requirement} declares depends=${dependency}, which is not a requirement in this project.`,
            {
              target: requirement,
              fix: `Correct the id in ${requirement}'s specgate:trace comment, or add a traceability row for ${dependency}.`,
            }
          )
        );
      }

      for (const requirement of graph.selfReferential) {
        graphProblems.push(
          error("self_dependency", `${requirement} declares that it depends on itself.`, {
            target: requirement,
            fix: `Remove \`depends=${requirement}\` from its specgate:trace comment.`,
          })
        );
      }

      if (graphProblems.length > 0) {
        if (this.agent.json) {
          this.agent.fail({ validation: null }, graphProblems);
          return;
        }
        this.logError("Requirement dependency problems:");
        for (const d of graphProblems) process.stderr.write(`  ${formatDiagnostic(d)}\n`);
        process.exit(1);
      }
    }

    // REQ-335: a requirement that names an interface operation names one that exists.
    // REQ-385: once delivered, or while being delivered; before that, a warning.
    let apiPending: typeof lockAdvisories = [];
    {
      const matrixStatus = new Map<string, string>();
      try {
        for (const row of parseTraceabilityRows(traceContent).rows || []) {
          if (row.requirement) matrixStatus.set(row.requirement, String(row.status || ""));
        }
      } catch {
        // A matrix that does not parse has been reported above.
      }
      const found = apiReferenceProblems(targetDir, {
        delivering,
        statusOf: (id) => matrixStatus.get(id),
      });
      apiPending = found.filter((d) => d.severity !== "error");
      const apiProblems = found.filter((d) => d.severity === "error");
      if (apiProblems.length > 0) {
        if (this.agent.json) {
          this.agent.fail({ validation: null }, apiProblems);
          return;
        }
        this.logError("API references that do not resolve:");
        for (const d of apiProblems) process.stderr.write(`  ${formatDiagnostic(d)}\n`);
        process.exit(1);
      }
    }

    this.checkCitedSources(targetDir);
    if (strict) this.checkJourneys(targetDir);
    this.checkDomainDocs(targetDir, strict);
    const skeletonOnly = this.isAdoptionSkeletonOnly(targetDir, featureFiles);
    const advisories = (
      skeletonOnly
        ? lockAdvisories.concat([
            {
              severity: "warning",
              code: "adoption_not_retrofilled",
              message:
                "The only scenario in this project is the adoption baseline. Nothing the codebase actually does is specified yet.",
              target: "features/adoption/baseline.feature",
              fix: 'Retro-fill one requirement you already rely on: specgate new "<behaviour>", then a test that mentions it, then specgate apply.',
            },
          ])
        : lockAdvisories
    ).concat(apiPending, this.notes);

    if (this.agent.json) {
      this.agent.emit({
        validation: {
          projectDir: targetDir,
          passed: true,
          features: featureCount,
          activeChanges: changeCount,
          traceabilityMode: traceMode,
          strictTdd,
          againstLock,
          packsChecked: lockChecked,
          adoptionRetrofilled: !skeletonOnly,
        },
        status: advisories,
      });
      process.exit(EXIT.OK);
    }

    this.logInfo("✅ Validation passed");
    this.logInfo(`- Features detected: ${featureCount}`);
    if (changeCount > 0) this.logInfo(`- Active changes: ${changeCount} (deltas valid)`);
    if (againstLock) {
      this.logInfo(
        lockChecked > 0
          ? `- Lock drift gate: passed (${lockChecked} pack(s) checked)`
          : "- Lock drift gate: no locked packs to check"
      );
    }
    this.logInfo("- Base SDD structure: complete");
    this.logInfo(`- Traceability mode: ${traceMode}`);
    if (strictTdd) {
      // The count travels with the pass. `passed` over rows that were never
      // checked is how the tool and its own documentation ended up disagreeing.
      let exempt = 0;
      try {
        exempt = countDraftExempt(parseTraceabilityRows(traceContent).rows || []);
      } catch {
        exempt = 0;
      }
      const verdict = this.notes.some((n) => n.code === "gate_rule_reported" && n.target === "tdd")
        ? `reported, not failed — ${this.policyNote || `${GATE_POLICY_FILE} sets tdd to warning`}`
        : "passed";
      this.logInfo(
        exempt > 0
          ? `- Strict TDD gate: ${verdict} (${exempt} row(s) exempt — still Draft, so not checked)`
          : `- Strict TDD gate: ${verdict}`
      );
      if (exempt > 0) {
        this.logFix([
          "A Draft row owes nothing yet, so --strict-tdd skips it. It starts being",
          "checked the moment its Status leaves Draft — `specgate apply <REQ>` does that.",
        ]);
      }
    }
    // usage-signal REQ-886: each signal found is in the JSON; the text says the summary.
    const quiet = new Set(["usage_signal_found", "usage_signal_shared"]);
    for (const n of this.notes.filter((x) => x.severity === "info" && !quiet.has(x.code))) {
      this.logInfo(`- ${n.message}`);
      if (n.fix) this.logFix(n.fix);
    }
    if (skeletonOnly) {
      this.logWarn("Adoption never retro-filled — the only scenario is the adoption baseline.");
      this.logFix([
        "This passes, but it certifies the skeleton, not the code.",
        "  specgate onboard                     # what this codebase already implies",
        '  specgate new "<behaviour>"            # one requirement you already rely on',
        "  # then a test that mentions REQ-NNN, and: specgate apply REQ-NNN",
      ]);
    }
    process.exit(0);
  }
}

/**
 * The project's bdd_cmd, or undefined when its harness config cannot be read —
 * a 0.35 project's `roles:` list is migrate 1.0's to fix, never a crash of validate (REQ-570).
 */
function bddCmdOf(projectDir: string): string | undefined {
  try {
    return readHarnessConfig(projectDir)?.bddCmd;
  } catch {
    return undefined;
  }
}

/** A linked git worktree (the harness's): its `.git` is a file, not a folder. */
function isWorktree(dir: string): boolean {
  try {
    return fs.statSync(path.join(dir, ".git")).isFile();
  } catch {
    return false;
  }
}

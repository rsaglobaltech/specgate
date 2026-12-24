/**
 * `specgate draft` — from a plan or brief to a reviewed specification, one
 * module at a time. (ADR-0029, docs/specs/draft-from-brief.md)
 *
 *   specgate draft                  the brief's modules, where each stands, what next
 *   specgate draft <module>         open the module's draft, or check it
 *   specgate draft <module> --agent "claude -p"   have an agent write it, then check it
 *   specgate draft --check <id>     the checklist on any change, as before
 *
 * Most projects start from a plan, and the path from that plan to a draft
 * used to take four commands, a hand edit of `change.yaml` and a prompt the
 * user had to write (#93, #94). `draft <module>` is the one command a person
 * repeats: the first run opens the draft and leaves `DRAFTING.md` for
 * whoever writes it; every run after that checks it and says what is next.
 */

import { missingApprovals } from "../../../lib/approvals";
import {
  LAYERED_SCHEMA,
  templateLayeredDesign,
  templateDraftTasks,
} from "../../../../packages/core/src/domain/ChangeLayers";
import * as fs from "node:fs";
import * as path from "node:path";
import { BaseCommand } from "../../../lib/command";
import * as ui from "../../../lib/ui";
import { c, sym } from "../../../lib/ui";
import { agentIo, wantsJson, type AgentDocument, type AgentIo } from "../../../lib/agent";
import { error, errorMessage, info } from "../../../lib/diagnostics";
import { briefFormAnswer, formProblem, saveBriefFormFile } from "../../../lib/brief-form";
import type { BriefFormAnswer } from "../../../lib/brief-form";
import type { BriefFormInput } from "../../../../packages/core/src/domain/BriefForm";
import { changesFor, type ReviewNote } from "../../../../packages/core/src/domain/ReviewNotes";
import { addressNotes, reviewNoteList } from "../../../lib/change-review";
import { resolveProjectDir } from "../../../lib/project-root";
import {
  actorSurfaces,
  briefModules,
  checkDraft,
  requirementTitles,
} from "../../../../packages/core/src/domain/DraftChecklist";
import {
  CHANGE_ID_RE,
  listArchivedIds,
  renderConfig,
  reserveReqRange,
  highestReservedReq,
  formatReqId,
  DEFAULT_CONFIG,
  listChangeIds,
  listDeltas,
} from "../../../../packages/core/src/infrastructure/ChangeWorkspace";
import { templateDelta } from "../../../../packages/core/src/domain/ChangeTemplates";
import { highestOnOtherBranches } from "../../../../packages/core/src/infrastructure/IdsAcrossBranches";
import {
  readHarnessConfig,
  resolveProfileAgent,
} from "../../../../packages/core/src/infrastructure/HarnessConfigFile";
import { phrases } from "../../../../packages/core/src/infrastructure/DiskLanguageRepository";
import { templateUseCases } from "../../../../packages/core/src/domain/UseCaseDelta";
import { draftingGuide, draftingPrompt } from "../../../draft/drafting-guide";
import {
  ensureProjectLanguage,
  modelFlows,
  modelOf,
  modelsText,
  projectLanguage,
} from "../../../draft/workshop-import";
import type { BriefContext, ModuleCards } from "../../../draft/drafting-guide";
import {
  NO_WRITE_HINT,
  runConfinedAgent,
  withOutsideDir,
  withWritePermission,
} from "../../../draft/confined-agent";
import {
  BRIEF_CARDS_FILE,
  BRIEF_CARDS_PASTE,
  briefCardsGuide,
  briefCardsPrompt,
  keepsEveryLine,
  BRIEF_SETUP_FILE,
  BRIEF_SETUP_PASTE,
  BRIEF_TEMPLATE,
  briefBody,
  briefSetupGuide,
  rootBrief,
  withRootBrief,
  briefSetupPrompt,
  briefFixPrompt,
  checkFrontMatter,
  frontMatter,
  frontMatterExplanation,
  noBriefExplanation,
} from "../../../draft/brief-setup";
import { checkBrief, briefReady, projectSurfaces } from "../../../draft/brief-check";
import {
  briefConstraints,
  briefData,
  briefIntegrations,
  briefStakeholders,
  cardValues,
  hasAttributes,
  moduleSection,
  qualityFor,
  readBriefBody,
  ruleAttributes,
} from "../../../../packages/core/src/domain/BriefCards";
import { specgateTagsByScenario } from "../../../../packages/core/src/domain/GherkinTags";
import { readDerivationSources } from "../../../../packages/core/src/infrastructure/DerivedMatrixSources";

import type { Diagnostic } from "../../../../packages/core/src/domain/Diagnostic";

const CHANGES = path.join("docs", "specs", "changes");

export interface DraftOptions {
  check: string;
  /** `--check` with no change id: the brief rules on the brief itself. */
  checkBrief: boolean;
  /** `draft <module>`: the module to open or check. */
  module: string;
  brief: string;
  maxRequirements: number;
  /** Requirement ids a new draft reserves. */
  reserve: number;
  /** `--reserve` was given: on an open draft it grows the range (REQ-177). */
  reserveGiven?: boolean;
  agent: string;
  /** `--profile <name>`: the agent of that profile (REQ-211). */
  profile?: string;
  /** `--new-brief`: write docs/brief.md from the template. */
  newBrief: boolean;
  /**
   * `--form`: "" reads the brief as a form; a file, or `-` for standard input,
   * is a form to write back into it (REQ-486, REQ-487).
   */
  form?: string;
  projectDir: string;
  json: boolean;
  /** `--no-agent`: the drafting guide for your own agent, even with `draft_profile` (REQ-689). */
  noAgent?: boolean;
  /** `--guide setup|cards`: print that guide for an agent, writing nothing (REQ-796). */
  guide?: "setup" | "cards";
}

/** Where `specgate draft` looks for the plan when `--brief` is not given. */
export const DEFAULT_BRIEF = "docs/brief.md";
const DEFAULT_RESERVE = 10;

/** `draft-bookings` → `bookings`; any other change id → `--check <id>`. */
export function draftModuleOf(changeId: string): string {
  return changeId.startsWith("draft-") ? changeId.slice("draft-".length) : `--check ${changeId}`;
}

function usage(): string {
  return (
    "Same as specgate propose --from-brief: a module of your brief becomes a draft change.\n\n" +
    "Usage:\n" +
    "  specgate draft                       your brief's modules, and the one to do next\n" +
    "  specgate draft <module>              open that module's draft — or check it, once it exists\n" +
    '  specgate draft <module> --agent "claude -p"\n' +
    "                                       have your agent write it, then check it\n" +
    "  specgate draft --check               the brief rules (B1–B13) on the brief, before drafting\n" +
    "  specgate draft --check <change-id>   the checklist on any change\n" +
    "  specgate draft --new-brief           write docs/brief.md to fill in, when you have none\n" +
    '  specgate draft --agent "claude -p"   have your agent propose the brief\'s front matter\n' +
    "  specgate draft --form [--json]       the brief as a form, each field with its line\n" +
    "  specgate draft --form <file|->       write a form — that JSON, values changed — back\n" +
    "                                       into the brief; every other byte of it is kept\n" +
    "  specgate draft --guide setup|cards   print the guide an agent follows to propose the\n" +
    "                                       front matter, or a section per module; writes nothing\n\n" +
    "  --brief <file>   Your plan or brief (default: docs/brief.md). Any markdown; a front\n" +
    "                   matter with modules, actors and surfaces lets the checklist do more.\n" +
    "  --reserve <n>    Requirement ids a new draft reserves (default 10, at most the --max-requirements).\n" +
    "                   On an open draft whose range is the last reserved, grows it to n.\n" +
    "  --agent <cmd>    Your agent's command. It gets the drafting guide on standard input,\n" +
    "                   or in a file if the command contains {prompt_file}. Whatever it writes\n" +
    "                   outside the draft is undone.\n" +
    "  --profile <name> The agent of that profile in .harness/profiles.yaml, instead of --agent.\n" +
    "  --no-agent       Write the drafting guide for your own agent, even when draft_profile is set.\n" +
    "  [--max-requirements <n>] [--project-dir <dir>] [--json]\n\n" +
    "The checklist (ADR-0029):\n" +
    "  D1 every requirement has a scenario          D5 a cited law or standard names its source\n" +
    "  D2 every requirement has a kind              D6 a stated value is in the brief or an assumption\n" +
    "  D3 a scenario per surface each actor uses    D7 an open question names what it blocks\n" +
    "  D4 a non-functional requirement is measured  D8 the draft is small enough to review\n" +
    "                                                D9 every scenario passes the harness gate's rules\n" +
    "                                                D10 no id the project already uses\n" +
    "                                                D12 an actor can get the ids it acts on\n" +
    "                                                D17 a brief quote is in the brief\n\n" +
    "Without a brief, D3, D6 and D17 cannot run, and the report says so.\n\n" +
    "The brief rules (ADR-0038) — errors stop a draft, warnings are for you:\n" +
    "  B1 front matter fields in the shape Specgate reads   B5 a vague word in a rule\n" +
    "  B2 the brief, and each module section, says something B6 a promised quantity with no number\n" +
    "  B3 a section per module, a module per section         B7 a framework or database in a rule\n" +
    "  B4 every module has rules, and examples              B8 more than 7 rules or 3 questions\n" +
    "                                                        B9 a declared actor never mentioned\n" +
    "                                                        B10 a rule that names a non-goal\n" +
    "                                                        B11 a condition after the rule (EARS)\n"
  );
}

export function parseArgs(argv: string[]): DraftOptions {
  const o: DraftOptions = {
    check: "",
    checkBrief: false,
    module: "",
    brief: "",
    maxRequirements: 25,
    reserve: DEFAULT_RESERVE,
    agent: "",
    newBrief: false,
    projectDir: ".",
    json: wantsJson(argv),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === "--check") {
      // `--check <change-id>` checks a draft; `--check` alone, the brief.
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("-")) o.checkBrief = true;
      else o.check = value();
    } else if (a === "--brief") o.brief = value();
    else if (a === "--max-requirements") o.maxRequirements = Number(value());
    else if (a === "--reserve") {
      o.reserve = Number(value());
      o.reserveGiven = true;
    } else if (a === "--agent") o.agent = value();
    else if (a === "--profile") o.profile = value();
    else if (a === "--no-agent") o.noAgent = true;
    else if (a === "--new-brief") o.newBrief = true;
    else if (a === "--guide") {
      const v = value();
      if (v !== "setup" && v !== "cards") throw new Error(`--guide takes setup or cards, not ${v}`);
      o.guide = v;
    } else if (a === "--form") {
      // `--form` alone reads; `--form <file>` or `--form -` writes, as `--check [<id>]`.
      const next = argv[i + 1];
      if (next === undefined || (next.startsWith("-") && next !== "-")) o.form = "";
      else o.form = value();
    } else if (a === "--project-dir") o.projectDir = value();
    else if (a === "--json") o.json = true;
    else if (a === "--help" || a === "-h") {
      process.stdout.write(usage());
      process.exit(0);
    } else if (!a.startsWith("-") && !o.module) o.module = a;
    else throw new Error(`unknown argument ${a}`);
  }
  if (o.check && o.module) {
    throw new Error("give a module or --check <change-id>, not both");
  }
  if (o.profile && o.agent) {
    throw new Error("give --agent or --profile, not both");
  }
  if (o.checkBrief && (o.module || o.agent || o.profile || o.newBrief)) {
    throw new Error("--check only checks the brief: run it on its own");
  }
  if (o.module && !CHANGE_ID_RE.test(o.module)) {
    throw new Error(
      `"${o.module}" is not a module name: use lowercase words and dashes, e.g. bookings`
    );
  }
  if (!Number.isInteger(o.maxRequirements) || o.maxRequirements < 1) {
    throw new Error("--max-requirements needs a positive integer");
  }
  if (!Number.isInteger(o.reserve) || o.reserve < 1 || o.reserve > o.maxRequirements) {
    throw new Error(`--reserve needs a whole number from 1 to ${o.maxRequirements}`);
  }
  if (
    o.form !== undefined &&
    (o.module || o.check || o.checkBrief || o.agent || o.profile || o.newBrief)
  ) {
    throw new Error(
      "--form reads or writes the brief: run it on its own, with --brief <file> at most"
    );
  }
  if (o.newBrief && (o.module || o.check || o.agent)) {
    throw new Error("--new-brief only writes the brief: run it on its own");
  }
  if (o.agent && o.check) {
    throw new Error("--agent drafts a module, or proposes the brief's front matter — not --check");
  }
  return o;
}

function specFiles(dir: string, rel = ""): string[] {
  const out: string[] = [];
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(path.join(dir, rel), { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const child = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...specFiles(dir, child));
    else if (e.name === "spec.md") out.push(child);
  }
  return out;
}

/** `spec.md` and the capability specs: values already reviewed in this project (#52). */
function projectSpecText(projectDir: string): string {
  try {
    const sources = readDerivationSources(projectDir);
    return [sources.spec || "", ...(sources.capabilities || []).map((c) => c.source)].join("\n");
  } catch {
    return "";
  }
}

/** The project's specification files, for D12's "where does this actor get the id". */
function projectSpecs(projectDir: string): Array<{ source: string }> {
  try {
    const sources = readDerivationSources(projectDir);
    return [sources.spec || "", ...(sources.capabilities || []).map((c) => c.source)].map(
      (source) => ({ source })
    );
  } catch {
    return [];
  }
}

/** REQ and SCN ids the project already uses, each with the requirement that owns it (#55). */
export function projectIds(projectDir: string): Map<string, string> {
  const owners = new Map<string, string>();
  try {
    const sources = readDerivationSources(projectDir);
    const specs = [sources.spec || "", ...(sources.capabilities || []).map((c) => c.source)];
    for (const id of requirementTitles(specs.map((source) => ({ source }))).keys()) {
      owners.set(id, id);
    }
    for (const f of sources.features || []) {
      for (const tags of Object.values(specgateTagsByScenario(f.source))) {
        const req = tags.find((t) => /^@REQ-/.test(t));
        for (const t of tags.filter((x) => /^@SCN-/.test(x))) {
          if (req) owners.set(t.slice(1), req.slice(1));
        }
      }
    }
  } catch {
    /* no project specification yet: nothing can collide */
  }
  return owners;
}

const readIf = (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined);

/** `assumptions.md` of every archived change, for MODIFIED requirements (#81). */
export function archivedAssumptions(projectDir: string): string {
  const archive = path.join(projectDir, CHANGES, "archive");
  let dirs: string[] = [];
  try {
    dirs = fs.readdirSync(archive).sort();
  } catch {
    return "";
  }
  return dirs
    .map((d) => readIf(path.join(archive, d, "assumptions.md")) || "")
    .filter(Boolean)
    .join("\n");
}

/** Whether a change was opened from a brief (`brief:` in change.yaml): a draft. */
export function briefOf(projectDir: string, changeId: string): string | undefined {
  const yaml = readIf(path.join(projectDir, CHANGES, changeId, "change.yaml")) || "";
  const m = /^brief:\s*["']?([^"'\n]+)["']?\s*$/m.exec(yaml);
  return m ? m[1].trim() : undefined;
}

/**
 * The checklist on one change, as `draft --check` runs it. Shared with
 * `change archive`, which refuses a draft that does not pass it (#57).
 */
/** A draft's `use-cases/UC-NNN.md`, by id (REQ-632); undefined when it has no use-cases.md. */
function useCaseSpecsIn(changeDir: string): Record<string, string> | undefined {
  if (!fs.existsSync(path.join(changeDir, "use-cases.md"))) return undefined;
  const dir = path.join(changeDir, "use-cases");
  const out: Record<string, string> = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    const m = /^(UC-\d+)\.md$/.exec(f);
    if (m) out[m[1]] = fs.readFileSync(path.join(dir, f), "utf8");
  }
  return out;
}

/** A draft's `state-machines/<Entity>.md` deltas, each with the machine it changes (REQ-639). */
function stateMachinesIn(projectDir: string, changeDir: string) {
  const dir = path.join(changeDir, "state-machines");
  if (!fs.existsSync(dir)) return undefined;
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const base = path.join(projectDir, "docs", "specs", "state-machines", f);
      return {
        file: path.relative(projectDir, path.join(dir, f)).split(path.sep).join("/"),
        delta: fs.readFileSync(path.join(dir, f), "utf8"),
        base: fs.existsSync(base) ? fs.readFileSync(base, "utf8") : null,
      };
    });
}

export function draftReport(
  projectDir: string,
  changeId: string,
  briefOption = "",
  maxRequirements = 25
): { report: ReturnType<typeof checkDraft> } | { failure: ReturnType<typeof error> } {
  const changeDir = path.join(projectDir, CHANGES, changeId);
  if (!fs.existsSync(changeDir)) {
    return {
      failure: error("draft_no_change", `No change '${changeId}' under ${CHANGES}/.`, {
        fix: "specgate change list — or open one with `specgate change new <id>`.",
      }),
    };
  }
  const specs = path.join(changeDir, "specs");
  const deltas = specFiles(specs).map((rel) => ({
    path: path.join(CHANGES, changeId, "specs", rel).split(path.sep).join("/"),
    source: fs.readFileSync(path.join(specs, rel), "utf8"),
  }));
  if (deltas.length === 0) {
    return {
      failure: error(
        "draft_no_specs",
        `Change '${changeId}' has no specs/<capability>/spec.md to check.`
      ),
    };
  }
  // The brief: --brief, else `brief: <path>` in change.yaml.
  const briefPath = briefOption || briefOf(projectDir, changeId);
  let brief: string | undefined;
  if (briefPath) {
    brief = readIf(path.resolve(projectDir, briefPath));
    if (brief === undefined) {
      return { failure: error("draft_no_brief", `The brief ${briefPath} does not exist.`) };
    }
  }
  // REQ-656: a value the DDD workshop's models state counts as stated (D6).
  const models = modelsText(projectDir);
  if (brief !== undefined && models) brief = `${brief}\n\n${models}`;
  return {
    report: checkDraft({
      language: projectLanguage(projectDir),
      deltas,
      brief,
      assumptions: readIf(path.join(changeDir, "assumptions.md")),
      archivedAssumptions: archivedAssumptions(projectDir),
      specText: projectSpecText(projectDir),
      idsInUse: projectIds(projectDir),
      specs: projectSpecs(projectDir),
      questions: readIf(path.join(changeDir, "questions.md")),
      maxRequirements,
      // REQ-626: a draft with use-cases.md names a use case for every requirement.
      useCases: readIf(path.join(changeDir, "use-cases.md")),
      // REQ-632: the specification of each use case, by id.
      useCaseSpecs: useCaseSpecsIn(changeDir),
      // REQ-639: the entities' state machines the draft writes.
      stateMachines: stateMachinesIn(projectDir, changeDir),
      catalog: readIf(path.join(projectDir, "docs", "specs", "use-cases.md")),
    }),
  };
}

// ── draft <module> and draft: the brief-first path ─────────────────────────────

/** Where a module of the brief stands. */
export type ModuleState = "not started" | "not written" | "drafting" | "ready" | "archived";

export interface ModuleStatus {
  module: string;
  change: string;
  state: ModuleState;
  /** Open checklist findings, while drafting. */
  findings: number;
  /** The archive directory's name, once archived. */
  archivedAs?: string;
  /** walkthrough-fixes-2 REQ-784: a ready draft a person approved — delivery comes next, not approval. */
  approved?: boolean;
}

/** The placeholder `templateDelta` writes: a draft nobody has written yet. */
const PLACEHOLDER = "feature=features/<area>/<name>.feature";

function deltaSources(projectDir: string, changeId: string): string[] {
  const specs = path.join(projectDir, CHANGES, changeId, "specs");
  return specFiles(specs).map((rel) => fs.readFileSync(path.join(specs, rel), "utf8"));
}

export function moduleStatus(projectDir: string, module: string, brief = ""): ModuleStatus {
  const change = `draft-${module}`;
  const archived = listArchivedIds(projectDir).find(
    (id) => id === change || id.endsWith(`-${change}`)
  );
  const base = { module, change, findings: 0 };
  if (!fs.existsSync(path.join(projectDir, CHANGES, change))) {
    return archived
      ? { ...base, state: "archived", archivedAs: archived }
      : { ...base, state: "not started" };
  }
  const deltas = deltaSources(projectDir, change);
  if (deltas.length === 0 || deltas.every((d) => d.includes(PLACEHOLDER))) {
    return { ...base, state: "not written" };
  }
  const result = draftReport(projectDir, change, brief);
  if ("failure" in result) return { ...base, state: "drafting", findings: 1 };
  const findings = errorCount(result.report.status);
  return {
    ...base,
    state: findings === 0 ? "ready" : "drafting",
    findings,
    approved: findings === 0 && isApprovedChange(projectDir, change),
  };
}

/**
 * Where the brief stands, for `status`: its modules, and the first one not
 * yet archived. Null when there is no brief, or it lists no modules.
 */
/** Whether a person approved the change (REQ-745): what `apply` asks before it delivers. */
function isApprovedChange(projectDir: string, changeId: string): boolean {
  try {
    return missingApprovals(projectDir, changeId) === null;
  } catch {
    return false;
  }
}

export function briefProgress(
  projectDir: string
): { brief: string; modules: ModuleStatus[]; next?: ModuleStatus } | null {
  const text = readIf(path.join(projectDir, DEFAULT_BRIEF));
  if (text === undefined) return null;
  const modules = briefModules(text).map((m) => moduleStatus(projectDir, m));
  if (modules.length === 0) return null;
  // A ready draft is reviewed and then applied (ADR-0035): the next module to
  // draft is the first that is neither archived nor ready.
  return {
    brief: DEFAULT_BRIEF,
    modules,
    next: modules.find((m) => m.state !== "archived" && m.state !== "ready"),
  };
}

/** What to run for this module, given where it stands. */
export function draftNextCommand(s: ModuleStatus): string {
  // walkthrough-fixes-2 REQ-784: a ready draft waits for a person's approval before anything is applied.
  if (s.state === "ready")
    return s.approved ? "specgate apply" : `specgate change approve ${s.change}`;
  return `specgate propose --from-brief ${s.module}`;
}

/** `➜ claude -p … is drafting catalogo…`, and why a flag was added. */
function agentLine(command: string, doing: string, added: boolean): string {
  return (
    `  ${c.brand}${sym.next}${c.reset}  ${ui.cmd(command)}  ${doing}${ui.muted("…")}\n` +
    (added
      ? `     ${ui.muted("edit permission added: claude -p cannot write files otherwise")}\n`
      : "") +
    "\n"
  );
}

/** Each module of the brief and where it stands, on one line: `auth ✔ ready · catalog ○ not started`. */
function briefLine(projectDir: string, brief: string): string | null {
  const text = readIf(path.resolve(projectDir, brief));
  const modules = text === undefined ? [] : briefModules(text);
  if (modules.length < 2) return null;
  const mark: Record<ModuleState, string> = {
    archived: `${ui.state("done")} archived`,
    ready: `${ui.state("ready")} ready`,
    drafting: `${ui.state("doing")} drafting`,
    "not written": `${ui.state("todo")} opened`,
    "not started": `${ui.state("todo")} not started`,
  };
  const states = modules.map((m) => moduleStatus(projectDir, m, brief));
  const done = states.filter((s) => s.state === "archived").length;
  return (
    states.map((s) => `${s.module} ${mark[s.state]}`).join(ui.muted(` ${sym.bullet} `)) +
    ui.muted(`   (${done} of ${modules.length} archived)`)
  );
}

/**
 * What keeps a draft from Ready to review: its errors. A warning — such as a
 * question that says it blocks nothing (REQ-176) — is shown, never counted.
 */
function errorCount(status: ReadonlyArray<{ severity?: string }>): number {
  return status.filter((d) => d.severity === "error").length;
}

/**
 * A second `--agent` pass on a draft with findings: the agent cannot run the
 * checker (it may only edit), so it gets the findings in its prompt — without
 * them it would redraft blind and leave the same ones behind.
 */
export function openFindings(projectDir: string, changeId: string, brief: string): string {
  if (!fs.existsSync(path.join(projectDir, CHANGES, changeId))) return "";
  const result = draftReport(projectDir, changeId, brief);
  if ("failure" in result || errorCount(result.report.status) === 0) return "";
  const lines = result.report.status
    .filter((d) => d.severity === "error")
    .map((d) => `- ${d.code}: ${d.message}${d.fix ? `\n  fix: ${d.fix}` : ""}`);
  return (
    "\n\n---\n\n## The draft already exists. Fix these findings, and only these:\n\n" +
    lines.join("\n") +
    "\n"
  );
}

/** The first module of the brief, other than this one, not yet archived. */
function nextModuleAfter(projectDir: string, brief: string, current: string): string | null {
  const text = readIf(path.resolve(projectDir, brief));
  if (text === undefined) return null;
  return (
    briefModules(text).find(
      (m) => m !== current && moduleStatus(projectDir, m, brief).state !== "archived"
    ) || null
  );
}

/**
 * A brief kept outside the project — the client's text the studio proposes a
 * form from (REQ-488): nothing is written inside the project for it, no guide
 * and no move of a root brief.
 */
export function outsideProject(projectDir: string, brief: string): boolean {
  // Both through realpath: /var and /private/var are one folder on macOS.
  const real = (p: string) => {
    try {
      return fs.realpathSync(p);
    } catch {
      return p;
    }
  };
  const abs = path.resolve(projectDir, brief);
  const rel = path.relative(
    real(projectDir),
    path.join(real(path.dirname(abs)), path.basename(abs))
  );
  return rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);
}

/** `docs/specs/BRIEF-SETUP.md`: the guide an agent follows to propose the front matter. */
function writeSetupGuide(projectDir: string, brief: string): void {
  const file = path.join(projectDir, BRIEF_SETUP_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, briefSetupGuide(brief), "utf8");
}

/**
 * The guide has done its work once the front matter is complete (REQ-260):
 * left behind, it was an untracked file nobody said to commit or delete, and
 * the harness refuses a tree that is not clean (truck-flote, S47).
 */
function removeSetupGuide(projectDir: string): void {
  fs.rmSync(path.join(projectDir, BRIEF_SETUP_FILE), { force: true });
}

/** The next free SCN number, past every scenario the project or a change uses. */
export function nextScenario(projectDir: string): string {
  let max = 0;
  for (const id of projectIds(projectDir).keys()) {
    const m = /^SCN-(\d+)$/.exec(id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  const walk = (dir: string) => {
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      // change.yaml holds a change's reserved scenario range (REQ-157).
      else if (e.name.endsWith(".md") || e.name.endsWith(".feature") || e.name === "change.yaml") {
        for (const m of fs.readFileSync(full, "utf8").matchAll(/\bSCN-(\d+)\b/g)) {
          max = Math.max(max, Number(m[1]));
        }
      }
    }
  };
  walk(path.join(projectDir, "docs", "specs"));
  walk(path.join(projectDir, "features"));
  max = Math.max(max, highestOnOtherBranches(projectDir, "SCN"));
  for (const m of (readIf(path.join(projectDir, "spec.md")) || "").matchAll(/\bSCN-(\d+)\b/g)) {
    max = Math.max(max, Number(m[1]));
  }
  return `SCN-${String(max + 1).padStart(3, "0")}`;
}

/**
 * The next free UC number (REQ-626): past every use case the catalog, a
 * change's use-cases.md or a change's reserved `uc_range` names, here or on
 * another branch.
 */
export function nextUseCase(projectDir: string): string {
  let max = 0;
  const walk = (dir: string) => {
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name === "use-cases.md" || e.name === "change.yaml" || e.name.endsWith(".md")) {
        for (const m of fs.readFileSync(full, "utf8").matchAll(/\bUC-(\d+)\b/g)) {
          max = Math.max(max, Number(m[1]));
        }
      }
    }
  };
  walk(path.join(projectDir, "docs", "specs"));
  max = Math.max(max, highestOnOtherBranches(projectDir, "UC"));
  return `UC-${String(max + 1).padStart(3, "0")}`;
}

/** As many use case ids as requirement ids, from the next free one (REQ-626). */
export function reserveUseCaseRange(
  projectDir: string,
  reqRange: [string, string]
): [string, string] {
  const first = Number(nextUseCase(projectDir).slice(3));
  const count = Number(reqRange[1].slice(4)) - Number(reqRange[0].slice(4)) + 1;
  const id = (n: number) => `UC-${String(n).padStart(3, "0")}`;
  return [id(first), id(first + Math.max(1, count) - 1)];
}

/** Three scenario ids per requirement id, from the next free one (REQ-157). */
export function reserveScenarioRange(
  projectDir: string,
  reqRange: [string, string]
): [string, string] {
  const first = nextScenario(projectDir);
  const reqs = Number(reqRange[1].slice(4)) - Number(reqRange[0].slice(4)) + 1;
  const last = Number(first.slice(4)) + Math.max(1, reqs) * 3 - 1;
  return [first, `SCN-${String(last).padStart(3, "0")}`];
}

/** The one line to paste into any agent. */
export function pasteLine(module: string): string {
  return `Draft the ${module} module: follow ${CHANGES.split(path.sep).join("/")}/draft-${module}/DRAFTING.md`;
}

/** The draft's Discover (ADR-0044): product's layer, from the brief. */
function discoverFor(module: string, changeId: string, brief: string): string {
  return [
    `# Discover: ${changeId}`,
    "",
    "> Owner: product — what the business needs and why. No technology here: the",
    "> design says how.",
    "",
    "## Context",
    "",
    `The ${module} module of the brief (\`${brief}\`), written down as requirements and`,
    "scenarios a person can review before anything is built.",
    "",
    `In scope: what the brief says about ${module}. Out of scope: every other module of the brief.`,
    "",
    "## Use case",
    "",
    "<!-- What the person does, step by step, once this exists — in the brief's words. -->",
    "",
    "## Acceptance criteria",
    "",
    "<!-- One line each, numbered: - AC-1: … The design must answer every one. -->",
    "",
  ].join("\n");
}

/** The module's section of the brief, for `DRAFTING.md`; undefined when it has none. */
function moduleCards(briefText: string, module: string): ModuleCards | undefined {
  const section = moduleSection(briefText, module);
  if (!section) return undefined;
  return {
    source: section.source,
    values: cardValues(section),
    questions: section.questions.map((q) => q.text),
    quality: qualityFor(briefText, module).map((q) => q.text),
    attributes: section.rules.map((r) => ruleAttributes(r.text)).filter(hasAttributes),
  };
}

/** What every module's draft is handed from around the modules (REQ-900, REQ-903). */
function briefContext(briefText: string): BriefContext {
  const c = briefConstraints(briefText);
  const texts = (cards: Array<{ text: string }>) => cards.map((x) => x.text);
  return {
    stakeholders: briefStakeholders(briefText).map(({ name, role, interest }) => ({
      name,
      role,
      interest,
    })),
    constraints: texts(c.constraints),
    assumptions: texts(c.assumptions),
    dependencies: texts(c.dependencies),
    integrations: briefIntegrations(briefText).map((i) => i.text),
    data: briefData(briefText).map((d) => d.text),
  };
}

/** Open `draft-<module>`: the change, linked to the brief, with its guide. */
function openDraft(projectDir: string, module: string, brief: string, o: DraftOptions) {
  const changeId = `draft-${module}`;
  const dir = path.join(projectDir, CHANGES, changeId);
  const reqRange = reserveReqRange(projectDir, o.reserve) as [string, string];
  const scnRange = reserveScenarioRange(projectDir, reqRange);
  const ucRange = reserveUseCaseRange(projectDir, reqRange);
  const config = {
    ...DEFAULT_CONFIG,
    schema: LAYERED_SCHEMA,
    created: new Date().toISOString().slice(0, 10),
    rigor: "lite",
    req_range: reqRange,
  };
  const briefText = fs.readFileSync(path.resolve(projectDir, brief), "utf8");
  const created: string[] = [];
  // REQ-667: the brief's language becomes the project's, when it set none — listed with what was written.
  const language = ensureProjectLanguage(projectDir, briefText);
  if (language.written) created.push(".specgate/config.json");
  const write = (rel: string, contents: string) => {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, contents, "utf8");
    created.push(path.join(CHANGES, changeId, rel).split(path.sep).join("/"));
  };
  write(
    "DRAFTING.md",
    draftingGuide({
      module,
      changeId,
      brief,
      reqRange,
      firstScenario: scnRange[0],
      lastScenario: scnRange[1],
      ucRange,
      maxRequirements: o.maxRequirements,
      actors: actorSurfaces(briefText),
      cards: moduleCards(briefText, module),
      context: briefContext(briefText),
      // REQ-656: a module from a DDD workshop is drafted from its model too.
      model: modelOf(projectDir, module),
      modelFlows: modelFlows(projectDir, module),
      language: language.language,
    })
  );
  write(
    path.join("specs", module, "spec.md"),
    templateDelta(module, reqRange[0], phrases(projectDir))
  );
  write(
    "change.yaml",
    `${renderConfig(config).trimEnd()}\nscn_range: [${scnRange[0]}, ${scnRange[1]}]\nuc_range: [${ucRange[0]}, ${ucRange[1]}]\nbrief: ${brief}\n`
  );
  // REQ-626: the module's use cases travel with its requirements.
  write("use-cases.md", templateUseCases(changeId));
  // REQ-288: the three layers. The agent writes the deltas; product the
  // Discover's criteria, the architect and the developer the rest.
  write("discover.md", discoverFor(module, changeId, brief));
  write("design.md", templateLayeredDesign(changeId));
  write("tasks.md", templateDraftTasks());
  return { changeId, reqRange, created };
}

/**
 * Grow an open draft's range to `o.reserve` requirement ids (REQ-177). Ranges
 * are consecutive, so only the draft holding the last reserved ids can grow:
 * the ids after any other draft already belong to someone. Its guide is
 * rewritten with the new range; what the agent wrote is left as it is.
 */
function extendDraft(
  projectDir: string,
  module: string,
  brief: string,
  o: DraftOptions
):
  | { ok: true; reqRange: [string, string] }
  | { ok: false; code: string; message: string; fix: string } {
  const changeId = `draft-${module}`;
  const dir = path.join(projectDir, CHANGES, changeId);
  const yamlPath = path.join(dir, "change.yaml");
  const yaml = fs.readFileSync(yamlPath, "utf8");
  const req = /^req_range:\s*\[(REQ-\d+),\s*(REQ-\d+)\]/m.exec(yaml);
  const scn = /^scn_range:\s*\[(SCN-\d+),\s*(SCN-\d+)\]/m.exec(yaml);
  if (!req || !scn) {
    return {
      ok: false,
      code: "draft_range_unknown",
      message: `${changeId}/change.yaml has no req_range and scn_range to grow.`,
      fix:
        "Open the module again from the brief: remove the change, then run `specgate propose --from-brief " +
        module +
        "`.",
    };
  }
  const first = Number(req[1].slice(4));
  const last = Number(req[2].slice(4));
  const held = last - first + 1;
  if (o.reserve <= held) {
    return {
      ok: false,
      code: "draft_range_already_holds",
      message: `${changeId} already holds ${held} requirement ids (${req[1]}…${req[2]}).`,
      fix: `Ask for more than ${held}: specgate propose --from-brief ${module} --reserve ${held + 5}`,
    };
  }
  const scnFirst = Number(scn[1].slice(4));
  const scnLast = Number(scn[2].slice(4));
  const highestReq = highestReservedReq(projectDir);
  const highestScn = Number(nextScenario(projectDir).slice(4)) - 1;
  if (highestReq > last || highestScn > scnLast) {
    return {
      ok: false,
      code: "draft_range_not_last",
      message:
        `${changeId} holds ${req[1]}…${req[2]}, and ${formatReqId(last + 1)} onwards is ` +
        "already reserved or used elsewhere: ranges are consecutive, so only the last one can grow.",
      fix:
        "Open modules one at a time and grow each before opening the next, or put the extra " +
        "requirements in a module of their own.",
    };
  }
  const reqRange: [string, string] = [req[1], formatReqId(first + o.reserve - 1)];
  const scnRange: [string, string] = [
    scn[1],
    `SCN-${String(scnFirst + o.reserve * 3 - 1).padStart(3, "0")}`,
  ];
  fs.writeFileSync(
    yamlPath,
    yaml
      .replace(req[0], `req_range: [${reqRange[0]}, ${reqRange[1]}]`)
      .replace(scn[0], `scn_range: [${scnRange[0]}, ${scnRange[1]}]`),
    "utf8"
  );
  const briefText = fs.readFileSync(path.resolve(projectDir, brief), "utf8");
  fs.writeFileSync(
    path.join(dir, "DRAFTING.md"),
    draftingGuide({
      module,
      changeId,
      brief,
      reqRange,
      firstScenario: scnRange[0],
      lastScenario: scnRange[1],
      maxRequirements: o.maxRequirements,
      actors: actorSurfaces(briefText),
      cards: moduleCards(briefText, module),
    }),
    "utf8"
  );
  return { ok: true, reqRange };
}

const ICON: Record<ModuleState, () => string> = {
  "not started": () => ui.state("todo"),
  "not written": () => ui.state("todo"),
  drafting: () => ui.state("doing"),
  ready: () => ui.state("ready"),
  archived: () => ui.state("done"),
};

function describe(s: ModuleStatus): string {
  if (s.state === "drafting") return `drafting — ${s.findings} finding(s) to fix`;
  if (s.state === "ready") return "ready to review";
  if (s.state === "archived") return `archived (${s.archivedAs})`;
  if (s.state === "not written") return "opened, not written yet";
  return "not started";
}

/** What to run after this module, given where it stands. */
function nextFor(s: ModuleStatus | undefined): string {
  return s ? draftNextCommand(s) : "specgate status";
}

export class DraftCommand extends BaseCommand {
  /** How the person called it, for the header: `draft`, or `propose --from-brief`. */
  private readonly verb: string;

  /** What the command before this one did, in the same document: `propose --from-model`'s import (REQ-1016). */
  private readonly before: AgentDocument;

  constructor(args: string[] = [], verb = "draft", before: AgentDocument = {}) {
    super(args);
    this.verb = verb;
    this.before = before;
  }

  private io(json: boolean): AgentIo {
    const io = agentIo(json);
    return {
      ...io,
      emit: (doc, human) => io.emit({ ...this.before, ...doc }, human),
      fail: (doc, diags) => io.fail({ ...this.before, ...doc }, diags),
      usage: (doc, diags) => io.usage({ ...this.before, ...doc }, diags),
    };
  }

  public execute(): void {
    const io0: AgentIo = this.io(wantsJson(this.args));
    let o: DraftOptions;
    try {
      o = parseArgs(this.args);
    } catch (err) {
      // `parseArgs` throws Errors.
      io0.usage({ draft: null }, [
        error("draft_usage", (err as Error).message, { fix: "specgate draft --help" }),
      ]);
    }
    const opts = o!;
    // agent-routing REQ-689: the drafting agent, set apart, when none is named.
    if (opts.module && !opts.agent && !opts.profile && !opts.noAgent) {
      const draftProfile = readHarnessConfig(resolveProjectDir(opts.projectDir))?.draftProfile;
      if (draftProfile) opts.profile = draftProfile;
    }
    if (opts.profile) {
      try {
        opts.agent = resolveProfileAgent(resolveProjectDir(opts.projectDir), opts.profile);
      } catch (err) {
        io0.usage({ draft: null }, [
          error("draft_profile", (err as Error).message, {
            fix: "Name a profile .harness/profiles.yaml declares, or pass --agent.",
          }),
        ]);
      }
    }
    if (opts.guide) return this.guide(opts);
    if (opts.form !== undefined) return this.form(opts);
    if (opts.checkBrief) return this.checkBrief(opts);
    if (opts.check) return this.check(opts);
    if (opts.module) return this.module(opts);
    return this.overview(opts);
  }

  /** The brief's path and text, or the failure that says where to put it. */
  private brief(projectDir: string, opts: DraftOptions, linked?: string) {
    const rel = opts.brief || linked || DEFAULT_BRIEF;
    const text = readIf(path.resolve(projectDir, rel));
    if (text !== undefined) return { rel, text };
    const io: AgentIo = this.io(opts.json);
    io.fail({ draft: null }, [
      error("draft_no_brief", `No plan or brief at ${rel}.`, {
        fix:
          `Save your plan or brief as ${DEFAULT_BRIEF} — any markdown — then run \`specgate propose --from-brief\`. ` +
          "Somewhere else: --brief <file>.",
      }),
    ]);
  }

  // ── specgate draft ──────────────────────────────────────────────────────────

  private overview(opts: DraftOptions): void {
    const io: AgentIo = this.io(opts.json);
    const projectDir = resolveProjectDir(opts.projectDir);
    const rel = opts.brief || DEFAULT_BRIEF;
    const file = path.resolve(projectDir, rel);
    if (opts.newBrief) return this.newBrief(opts, file, rel);

    const text = readIf(file);
    // (a) No brief: what one is, and how to get one.
    if (text === undefined) {
      if (!opts.json) {
        process.stdout.write(ui.header(this.verb) + `${noBriefExplanation(rel)}\n`);
        process.exitCode = 1;
        return;
      }
      io.fail({ draft: null }, [
        error("draft_no_brief", `No plan or brief at ${rel}.`, {
          fix:
            `Save your plan or brief as ${rel} — any markdown — then run \`specgate propose --from-brief\`. ` +
            "No plan yet: `specgate propose --from-brief --new-brief` writes one to fill in. Somewhere else: --brief <file>.",
        }),
      ]);
    }
    const brief = { rel, text: text! };
    // REQ-259: the client's text at the root goes where the template asks
    // for it, before anything is explained or proposed over the placeholder.
    const outside = outsideProject(projectDir, rel);
    const moved = outside ? null : withRootBrief(projectDir, brief.text);
    if (moved) {
      fs.writeFileSync(file, moved.text, "utf8");
      brief.text = moved.text;
      if (!opts.json) {
        process.stdout.write(
          ui.info(
            `${moved.root} at the root looked like the brief: its text is now below the front matter of ${rel}. ${moved.root} is kept.`
          )
        );
      }
    }
    if (opts.agent) return this.frontMatterWithAgent(opts, projectDir, brief);

    // (b) No front matter: every field, explained, and the agent to propose it.
    if (frontMatter(brief.text) === null) {
      if (!outside) writeSetupGuide(projectDir, rel);
      io.emit(
        {
          draft: {
            brief: rel,
            frontMatter: null,
            guide: BRIEF_SETUP_FILE,
            prompt: BRIEF_SETUP_PASTE,
            next: 'specgate propose --from-brief --agent "claude -p"',
          },
        },
        () =>
          process.stdout.write(
            ui.header(this.verb, rel) +
              frontMatterExplanation(rel) +
              "\n" +
              ui.section("Or let your agent propose it") +
              "  Paste this into Claude Code, Cursor, Codex…\n\n" +
              ui.quote(BRIEF_SETUP_PASTE) +
              ui.next(
                'specgate propose --from-brief --agent "claude -p"',
                "Specgate calls your agent for you — then review the four fields and run specgate propose --from-brief again"
              )
          )
      );
      return;
    }

    // (c) A front matter with problems: each in plain words, with its fix.
    const problems = checkFrontMatter(brief.text);
    if (problems.length > 0) {
      io.emit(
        {
          draft: {
            brief: rel,
            frontMatter: "invalid",
            next: `edit ${rel}, then specgate propose --from-brief`,
          },
          status: problems.map((p) => error(p.code, p.message, { fix: p.fix })),
        },
        () => {
          const out = process.stdout;
          out.write(ui.header(this.verb, rel));
          out.write(
            `  The front matter at the top of ${rel} needs ${problems.length} fix(es):\n\n`
          );
          for (const p of problems) out.write(ui.fail(p.message) + ui.fix(p.fix));
          // REQ-246: what each field is for, a template actor left behind, and
          // the agent that can propose them — what forja's template promises.
          out.write("\n" + frontMatterExplanation(rel, true));
          // REQ-251: the client's text pushed first sits at the root.
          const atRoot = rootBrief(projectDir, brief.text);
          if (atRoot) {
            out.write(
              ui.warn(
                `${atRoot} at the root looks like the brief: its text goes below the front matter of ${rel}.`
              ) + "\n"
            );
          }
          const actors = [...actorSurfaces(brief.text).keys()];
          // REQ-246: forja's template leaves Customer as the only actor and no
          // modules. Customer among other actors is a person the brief names.
          if (
            actors.length === 1 &&
            actors[0] === "customer" &&
            briefModules(brief.text).length === 0
          ) {
            out.write(
              ui.warn(
                "The actor Customer is the one forja's template writes: keep it only if the brief has customers, and name the people it describes."
              ) + "\n"
            );
          }
          out.write(
            "\n" +
              ui.section("Or let your agent propose them") +
              `  ${ui.cmd('specgate draft --agent "claude -p"')}  ${ui.muted("— then review what it wrote")}\n` +
              `  ${ui.cmd("specgate propose --from-brief --guide setup")}  ${ui.muted("— the guide, for an agent you run yourself")}\n`
          );
          out.write(ui.next("specgate propose --from-brief", `once they are fixed in ${rel}`));
        }
      );
      process.exitCode = 1;
      return;
    }
    if (!outside) removeSetupGuide(projectDir);

    // (c') The body: an empty brief, a module without its section or cards.
    const findings = checkBrief(brief.text, rel, projectSurfaces(projectDir));
    const errors = findings.filter((d) => d.severity === "error");
    if (errors.length > 0) {
      io.emit(
        {
          draft: { brief: rel, ready: false, next: "specgate propose --from-brief --check" },
          status: findings,
        },
        () => {
          const out = process.stdout;
          out.write(ui.header(this.verb, rel));
          out.write(`  ${rel} needs ${errors.length} fix(es) before a module is drafted:\n\n`);
          writeBriefFindings(errors);
          out.write(
            ui.next("specgate propose --from-brief --check", `once they are fixed in ${rel}`)
          );
        }
      );
      process.exitCode = 1;
      return;
    }
    const warnings = findings.filter((d) => d.severity === "warning").length;

    // (d) Ready: the modules, where each stands, what is next.
    const modules = briefModules(brief.text);
    const states = modules.map((m) => moduleStatus(projectDir, m, rel));
    const pending = states.find((s) => s.state !== "archived");
    const next = nextFor(pending);
    const product = /^product:\s*(.+)$/m.exec(frontMatter(brief.text) || "");

    io.emit({ draft: { brief: rel, modules: states, next }, status: findings }, () => {
      const out = process.stdout;
      out.write(ui.header(this.verb, rel));
      if (product) out.write(ui.kv("Product", ui.bold(product[1].trim()), 10));
      const archived = states.filter((s) => s.state === "archived").length;
      out.write(ui.kv("Progress", ui.progress(archived, states.length, "archived"), 10));
      out.write("\n" + ui.section("Modules"));
      out.write(
        ui.table(states.map((s) => [`${ICON[s.state]()} ${s.module}`, ui.muted(describe(s))]))
      );
      if (warnings > 0) {
        out.write(
          "\n" +
            ui.info(
              `${warnings} warning(s) on the brief's wording ${ui.muted("— specgate propose --from-brief --check")}`
            )
        );
      }
      // REQ-797: no section yet — the guide the draft step sends the agent to.
      if (modules.length > 0 && readBriefBody(brief.text).modules.length === 0) {
        out.write(
          "\n" +
            ui.info(
              `No \`## Module:\` sections yet ${ui.muted("— the guide to add them: specgate propose --from-brief --guide cards")}`
            )
        );
      }
      out.write(
        pending
          ? ui.next(next)
          : "\n" +
              ui.ok("Every module is drafted and archived.") +
              ui.next(next, "what to build first")
      );
    });
  }

  /**
   * `--guide setup|cards` (REQ-796): the guide an agent follows, printed. The
   * skill sends the agent here rather than to a file only `--agent` writes —
   * one left behind is an untracked file the harness refuses (REQ-260).
   */
  private guide(opts: DraftOptions): void {
    const io: AgentIo = this.io(opts.json);
    const projectDir = resolveProjectDir(opts.projectDir);
    const brief = this.brief(projectDir, opts)!;
    let text: string;
    if (opts.guide === "setup") text = briefSetupGuide(brief.rel);
    else {
      const modules = briefModules(brief.text);
      if (modules.length === 0) {
        io.fail({ draft: null }, [
          error("draft_guide_no_modules", `The front matter of ${brief.rel} lists no module.`, {
            fix: "Propose the front matter first: `specgate propose --from-brief --guide setup`.",
          }),
        ]);
      }
      text = briefCardsGuide(brief.rel, modules);
    }
    io.emit({ draft: { brief: brief.rel, guide: { name: opts.guide, text } } }, () =>
      process.stdout.write(text)
    );
  }

  /** `--check`: the brief rules on the brief, writing nothing (ADR-0038). */
  private checkBrief(opts: DraftOptions): void {
    const io: AgentIo = this.io(opts.json);
    const projectDir = resolveProjectDir(opts.projectDir);
    const brief = this.brief(projectDir, opts)!;
    const findings = checkBrief(brief.text, brief.rel, projectSurfaces(projectDir));
    const errors = findings.filter((d) => d.severity === "error").length;
    const warnings = findings.filter((d) => d.severity === "warning").length;
    const first = briefModules(brief.text).find(
      (m) => moduleStatus(projectDir, m, brief.rel).state !== "archived"
    );
    const next =
      errors > 0
        ? "specgate propose --from-brief --check"
        : first
          ? `specgate propose --from-brief ${first}`
          : "specgate propose --from-brief";
    io.emit(
      {
        draft: { brief: brief.rel, ready: errors === 0, errors, warnings, next },
        status: findings,
      },
      () => {
        const out = process.stdout;
        out.write(ui.header(`${this.verb} --check`, brief.rel));
        writeBriefFindings(findings);
        out.write(
          errors > 0
            ? (findings.length ? "\n" : "") +
                ui.fail(
                  `${ui.bold(`${errors} error(s) to fix before drafting`)} ${ui.muted("— each says how")}`
                )
            : (findings.length ? "\n" : "") +
                ui.ok(
                  ui.bold("Ready to draft") +
                    (warnings ? ui.muted(` — ${warnings} warning(s) for you to judge`) : "")
                )
        );
        out.write(
          ui.next(next, errors > 0 ? `once they are fixed in ${brief.rel}` : "the first module")
        );
      }
    );
    process.exitCode = errors > 0 ? 1 : 0;
  }

  /**
   * `--form`: the brief as a form, each field with its line (REQ-486); with a
   * file, or `-` for standard input, that form written back into the brief,
   * only what changed rewritten (REQ-487).
   */
  private form(opts: DraftOptions): void {
    const io: AgentIo = this.io(opts.json);
    const projectDir = resolveProjectDir(opts.projectDir);
    const brief = opts.brief || DEFAULT_BRIEF;
    const nullShape = { form: null };
    if (opts.form === "") {
      const answer = briefFormAnswer(projectDir, brief);
      io.emit({ ...answer }, () => writeForm(this.verb, answer));
      return;
    }
    let input: unknown;
    try {
      const source =
        opts.form === "-"
          ? fs.readFileSync(0, "utf8")
          : fs.readFileSync(path.resolve(opts.form!), "utf8");
      input = JSON.parse(source);
    } catch (err) {
      io.fail(nullShape, [
        error(
          "brief_form_unreadable",
          `The form ${opts.form} cannot be read as JSON: ${errorMessage(err)}`,
          {
            fix: "Pass the file `specgate propose --from-brief --form --json` printed, with its values changed.",
          }
        ),
      ]);
    }
    // The whole answer `{ form, status }` is accepted as well as its `form`.
    const form =
      input && typeof input === "object" && "form" in (input as object)
        ? (input as { form: unknown }).form
        : input;
    const problem = formProblem(form);
    if (problem) {
      io.fail(nullShape, [
        error("brief_form_invalid", problem, {
          fix: "Pass the file `specgate propose --from-brief --form --json` printed, with its values changed.",
        }),
      ]);
    }
    const answer = saveBriefFormFile(projectDir, brief, form as BriefFormInput);
    io.emit({ ...answer }, () => writeForm(this.verb, answer));
  }

  /** `--new-brief`: the template, never over a brief that exists. */
  private newBrief(opts: DraftOptions, file: string, rel: string): void {
    const io: AgentIo = this.io(opts.json);
    if (fs.existsSync(file)) {
      io.fail({ draft: null }, [
        error("draft_brief_exists", `${rel} already exists — nothing was written.`, {
          fix: "Edit it, then run `specgate propose --from-brief`; it says what the top of the brief still needs.",
        }),
      ]);
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, BRIEF_TEMPLATE, "utf8");
    io.emit(
      { draft: { brief: rel, written: true, next: "specgate propose --from-brief --check" } },
      () =>
        process.stdout.write(
          ui.header(`${this.verb} --new-brief`) +
            ui.ok(`Wrote ${rel} — a brief to fill in.`) +
            "\n  Fill it in, in your own words:\n" +
            "    1. The four fields at the top — product, surfaces, actors, modules.\n" +
            "       Each has an example in the comment above it.\n" +
            "    2. Why — the problem, and a success you can measure.\n" +
            "    3. Per module, a section: its Rules, an Example per rule, and the\n" +
            "       Questions you cannot answer yet.\n\n" +
            "  Have a plan or an email already? Paste it under Notes — your agent can\n" +
            '  turn it into the module sections: specgate propose --from-brief --agent "claude -p"\n' +
            ui.next(
              "specgate propose --from-brief --check",
              "it checks the brief and says what is missing"
            )
        )
    );
  }

  /**
   * `draft --agent` without a module: the agent proposes the front matter.
   * It may write only the brief, and the brief below the front matter must
   * come back byte for byte — it is the client's words, and every draft is
   * checked against them.
   */
  private frontMatterWithAgent(
    opts: DraftOptions,
    projectDir: string,
    brief: { rel: string; text: string }
  ): void {
    const io: AgentIo = this.io(opts.json);
    const outside = outsideProject(projectDir, brief.rel);
    if (frontMatter(brief.text) !== null && checkFrontMatter(brief.text).length === 0) {
      const modules = briefModules(brief.text);
      if (modules.length > 0 && readBriefBody(brief.text).modules.length === 0) {
        return this.cardsWithAgent(opts, projectDir, brief, modules);
      }
      const first = modules[0];
      io.emit(
        {
          draft: {
            brief: brief.rel,
            frontMatter: "ok",
            next: `specgate propose --from-brief ${first}`,
          },
          form: briefFormAnswer(projectDir, brief.rel).form,
        },
        () =>
          process.stdout.write(
            ui.header(`${this.verb} --agent`, brief.rel) +
              ui.ok(
                `The front matter of ${brief.rel} is already there and complete — nothing for the agent to do.`
              ) +
              ui.next(`specgate propose --from-brief ${first}`)
          )
      );
      return;
    }
    if (!outside) writeSetupGuide(projectDir, brief.rel);
    const own = path
      .relative(projectDir, path.resolve(projectDir, brief.rel))
      .split(path.sep)
      .join("/");
    const agent = withWritePermission(opts.agent);
    if (outside)
      agent.command = withOutsideDir(
        agent.command,
        path.dirname(path.resolve(projectDir, brief.rel))
      );
    if (!opts.json) {
      process.stdout.write(
        ui.header(`${this.verb} --agent`, brief.rel) +
          agentLine(agent.command, `is proposing the front matter of ${brief.rel}`, agent.added)
      );
    }
    let run = runConfinedAgent({
      projectDir,
      changeId: "brief",
      allowed: (rel) => rel === own,
      command: agent.command,
      prompt: briefSetupPrompt(briefSetupGuide(brief.rel)),
      showOutput: !opts.json,
    });
    // A front matter with problems gets the agent once more, told what they are (REQ-653).
    const first = readIf(path.resolve(projectDir, brief.rel)) ?? "";
    const toFix =
      run.ok && frontMatter(first) !== null && briefBody(first) === briefBody(brief.text)
        ? checkFrontMatter(first)
        : [];
    if (toFix.length > 0) {
      if (!opts.json)
        process.stdout.write(
          "\n" + ui.info(`The front matter has ${toFix.length} problem(s): the agent fixes them.`)
        );
      const again = runConfinedAgent({
        projectDir,
        changeId: "brief",
        allowed: (rel) => rel === own,
        command: agent.command,
        prompt: briefFixPrompt(briefSetupGuide(brief.rel), toFix),
        showOutput: !opts.json,
      });
      run = { ...again, reverted: [...run.reverted, ...again.reverted] };
    }
    if (run.problem === "no_git") {
      io.fail({ draft: null }, [
        error("draft_agent_needs_git", "--agent needs a git repository.", {
          fix:
            "Git is how Specgate finds what the agent wrote and undoes anything else. Run `git init`, " +
            `then try again — or paste this into your agent yourself: ${BRIEF_SETUP_PASTE}`,
        }),
      ]);
    }
    if (run.reverted.length > 0 && !opts.json) {
      process.stdout.write(
        "\n" +
          ui.warn(
            `${sym.undo} Undone — the agent wrote outside the brief: ${run.reverted.join(", ")}`
          )
      );
    }
    const after = readIf(path.resolve(projectDir, brief.rel)) ?? "";
    if (briefBody(after) !== briefBody(brief.text)) {
      fs.writeFileSync(path.resolve(projectDir, brief.rel), brief.text, "utf8");
      io.fail({ draft: null }, [
        error(
          "draft_brief_body_changed",
          "The agent changed the brief itself, not only its front matter — undone.",
          {
            fix: `${brief.rel} is back as it was. Try again, or write the four fields yourself (\`specgate propose --from-brief\` shows them).`,
          }
        ),
      ]);
    }
    if (!run.ok) {
      io.fail({ draft: null }, [
        error("draft_agent_failed", `The agent ${run.detail}.`, {
          fix: `Check the command runs on its own, or paste this into your agent: ${BRIEF_SETUP_PASTE}`,
        }),
      ]);
    }
    const proposed = frontMatter(after);
    if (proposed === null) {
      io.fail({ draft: null }, [
        error("draft_no_front_matter", "The agent wrote no front matter.", {
          fix: `${NO_WRITE_HINT} Or run \`specgate propose --from-brief\` to see the four fields, and write them yourself.`,
        }),
      ]);
    }
    const problems = checkFrontMatter(after);
    if (problems.length === 0 && !outside) removeSetupGuide(projectDir);
    io.emit(
      {
        draft: { brief: brief.rel, frontMatter: proposed, next: "specgate propose --from-brief" },
        // What the agent proposed, as the form the studio shows (REQ-488).
        form: briefFormAnswer(projectDir, brief.rel).form,
        status: problems.map((p) => error(p.code, p.message, { fix: p.fix })),
      },
      () => {
        const out = process.stdout;
        out.write(ui.rule() + "\n");
        out.write(ui.ok(`The agent proposed this, at the top of ${brief.rel}:`) + "\n");
        out.write(ui.block(["---", ...proposed!.split("\n"), "---"].join("\n")));
        out.write("\n" + ui.info("Your brief below it is unchanged."));
        if (problems.length > 0) {
          out.write(`\n  It still needs ${problems.length} fix(es):\n`);
          for (const p of problems) out.write(ui.fail(p.message) + ui.fix(p.fix));
        }
        out.write(
          ui.next("specgate propose --from-brief", "review it — change anything — then run it")
        );
      }
    );
  }

  /**
   * `draft --agent` on a brief with its front matter and no module sections:
   * the agent proposes one section per module from the brief's own text. It
   * may write only the brief, and must keep every line already there.
   */
  private cardsWithAgent(
    opts: DraftOptions,
    projectDir: string,
    brief: { rel: string; text: string },
    modules: string[]
  ): void {
    const io: AgentIo = this.io(opts.json);
    const guide = briefCardsGuide(brief.rel, modules);
    if (!outsideProject(projectDir, brief.rel)) {
      const guideFile = path.join(projectDir, BRIEF_CARDS_FILE);
      fs.mkdirSync(path.dirname(guideFile), { recursive: true });
      fs.writeFileSync(guideFile, guide, "utf8");
    }
    const own = path
      .relative(projectDir, path.resolve(projectDir, brief.rel))
      .split(path.sep)
      .join("/");
    const agent = withWritePermission(opts.agent);
    if (outsideProject(projectDir, brief.rel)) {
      agent.command = withOutsideDir(
        agent.command,
        path.dirname(path.resolve(projectDir, brief.rel))
      );
    }
    if (!opts.json) {
      process.stdout.write(
        ui.header(`${this.verb} --agent`, brief.rel) +
          agentLine(agent.command, `is proposing the module sections of ${brief.rel}`, agent.added)
      );
    }
    const run = runConfinedAgent({
      projectDir,
      changeId: "brief",
      allowed: (rel) => rel === own,
      command: agent.command,
      prompt: briefCardsPrompt(guide),
      showOutput: !opts.json,
    });
    if (run.problem === "no_git") {
      io.fail({ draft: null }, [
        error("draft_agent_needs_git", "--agent needs a git repository.", {
          fix: `Run \`git init\`, then try again — or paste this into your agent yourself: ${BRIEF_CARDS_PASTE}`,
        }),
      ]);
    }
    if (run.reverted.length > 0 && !opts.json) {
      process.stdout.write(
        "\n" +
          ui.warn(
            `${sym.undo} Undone — the agent wrote outside the brief: ${run.reverted.join(", ")}`
          )
      );
    }
    const file = path.resolve(projectDir, brief.rel);
    const after = readIf(file) ?? "";
    if (!keepsEveryLine(brief.text, after)) {
      fs.writeFileSync(file, brief.text, "utf8");
      io.fail({ draft: null }, [
        error(
          "draft_brief_text_lost",
          "The agent changed or removed a line of the brief, not only added sections — undone.",
          {
            fix: `${brief.rel} is back as it was. Try again, or write the sections yourself: \`## Module: ${modules[0]}\` with Rules, Examples and Questions.`,
          }
        ),
      ]);
    }
    if (!run.ok) {
      io.fail({ draft: null }, [
        error("draft_agent_failed", `The agent ${run.detail}.`, {
          fix: `Check the command runs on its own, or paste this into your agent: ${BRIEF_CARDS_PASTE}`,
        }),
      ]);
    }
    const added = readBriefBody(after).modules.map((m) => m.name);
    if (added.length === 0) {
      io.fail({ draft: null }, [
        error("draft_no_cards", "The agent added no module section.", {
          fix: `${NO_WRITE_HINT} Or write them yourself: \`## Module: ${modules[0]}\` with Rules, Examples and Questions.`,
        }),
      ]);
    }
    const findings = checkBrief(after, brief.rel, projectSurfaces(projectDir));
    const next = "specgate propose --from-brief --check";
    const form = briefFormAnswer(projectDir, brief.rel).form;
    io.emit({ draft: { brief: brief.rel, sections: added, next }, form, status: findings }, () => {
      const out = process.stdout;
      out.write(ui.rule() + "\n");
      out.write(
        ui.ok(
          `The agent proposed ${added.length} module section(s) in ${brief.rel}: ${added.join(", ")}`
        ) + "\n"
      );
      out.write(ui.info("Every line you wrote is still there."));
      out.write(ui.next(next, "review the sections — change anything — then check them"));
    });
  }

  // ── specgate draft <module> ─────────────────────────────────────────────────

  private module(opts: DraftOptions): void {
    const io: AgentIo = this.io(opts.json);
    const projectDir = resolveProjectDir(opts.projectDir);
    const changeId = `draft-${opts.module}`;
    const status = moduleStatus(projectDir, opts.module);

    if (status.state === "archived") {
      io.emit(
        {
          draft: {
            module: opts.module,
            change: changeId,
            state: "archived",
            next: "specgate propose --from-brief",
          },
        },
        () =>
          process.stdout.write(
            ui.header(`${this.verb} ${opts.module}`) +
              ui.ok(
                `${opts.module} is already drafted and archived ${ui.muted(`(${status.archivedAs})`)}`
              ) +
              ui.next(
                "specgate propose --from-brief",
                "the next module of the brief, or what to build first"
              )
          )
      );
      return;
    }

    if (status.state === "not started") {
      if (!fs.existsSync(path.join(projectDir, "spec.md"))) {
        io.fail({ draft: null }, [
          error("draft_no_project", "This folder is not a Specgate project yet.", {
            fix:
              "Run `specgate init` first, then `specgate propose --from-brief " +
              opts.module +
              "`.",
          }),
        ]);
      }
      const brief = this.brief(projectDir, opts)!;
      // A brief that is plain markdown, with no front matter, still drafts:
      // only the rules that apply to what it does say stop it.
      const blocking = checkBrief(brief.text, brief.rel, projectSurfaces(projectDir)).filter(
        (d) => d.code !== "brief_no_front_matter"
      );
      if (!briefReady(blocking)) {
        io.fail({ draft: null }, [
          error("brief_not_ready", `${brief.rel} is not ready to draft ${opts.module} from.`, {
            fix: "Fix what `specgate propose --from-brief --check` reports, then run this again.",
          }),
          ...blocking.filter((d) => d.severity === "error"),
        ]);
      }
      const listed = briefModules(brief.text);
      // Drafts opened before this one and still unwritten stop growing once it
      // takes the next ids: only the last range can (REQ-197).
      const waiting = unwrittenDrafts(projectDir, `draft-${opts.module}`);
      const opened = openDraft(projectDir, opts.module, brief.rel, opts);
      const ahead = waiting.length
        ? [
            info(
              "draft_other_unwritten",
              `${waiting.join(", ")} ${waiting.length === 1 ? "is" : "are"} not written yet; ${opened.changeId} now holds the last id range, so ${waiting.length === 1 ? "it" : "they"} can no longer grow.`,
              {
                fix: `Write ${waiting[0]} first, or before opening the next module grow it with specgate draft ${waiting[0].replace(/^draft-/, "")} --reserve <n>.`,
              }
            ),
          ]
        : [];
      const notes = [
        ...ahead,
        ...(listed.length > 0 && !listed.includes(opts.module)
          ? [
              info(
                "draft_module_not_in_brief",
                `${opts.module} is not among the brief's modules (${listed.join(", ")}).`,
                {
                  fix: "Add it to `modules:` in the brief's front matter, so `specgate propose --from-brief` lists it.",
                }
              ),
            ]
          : []),
      ];
      if (opts.agent) return this.withAgent(opts, projectDir, brief.rel, opened.created);
      io.emit(
        {
          draft: {
            module: opts.module,
            change: opened.changeId,
            state: "not written",
            brief: brief.rel,
            reserved: opened.reqRange,
            created: opened.created,
            prompt: pasteLine(opts.module),
            next: `specgate propose --from-brief ${opts.module}`,
          },
          status: notes,
        },
        () => {
          const out = process.stdout;
          const dir = `${CHANGES.split(path.sep).join("/")}/${opened.changeId}`;
          const files: Array<[string, string]> = [
            [`${dir}/DRAFTING.md`, "how to write it"],
            [`${dir}/specs/${opts.module}/spec.md`, "the requirements go here"],
            [`${dir}/change.yaml, discover.md, design.md, tasks.md`, "the layers"],
          ];
          const w = Math.max(...files.map((r) => r[0].length));
          out.write(
            ui.header(`${this.verb} ${opts.module}`, brief.rel) +
              ui.ok(
                `Draft ${ui.bold(opened.changeId)} opened ` +
                  ui.muted(`· REQ ids ${opened.reqRange[0]}…${opened.reqRange[1]} reserved`)
              ) +
              "\n" +
              files.map(([f, why]) => ui.fileLine("added", why ? ui.pad(f, w) : f, why)).join("") +
              "\n" +
              ui.section("Have your agent write it") +
              "  Paste this into Claude Code, Cursor, Codex…\n\n" +
              ui.quote(pasteLine(opts.module)) +
              ui.next(
                `specgate propose --from-brief ${opts.module} --agent "claude -p"`,
                `or let Specgate call it — then run specgate propose --from-brief ${opts.module} until it says Ready to review`
              )
          );
          // Every note above is built with a `fix`.
          for (const n of notes) out.write(ui.info(n.message) + ui.fix(n.fix!) + "\n");
        }
      );
      return;
    }

    const brief = this.brief(projectDir, opts, briefOf(projectDir, changeId))!;
    if (opts.reserveGiven) {
      const grown = extendDraft(projectDir, opts.module, brief.rel, opts);
      if (!grown.ok) {
        io.fail({ draft: null }, [
          error(grown.code, grown.message, { target: changeId, fix: grown.fix }),
        ]);
      } else if (opts.json) {
        process.stdout.write(
          `${JSON.stringify({ draft: { module: opts.module, change: changeId, reserved: grown.reqRange }, status: [] }, null, 2)}\n`
        );
      } else {
        process.stdout.write(
          ui.header(`${this.verb} ${opts.module}`, brief.rel) +
            ui.ok(
              `Draft ${ui.bold(changeId)} grown ` +
                ui.muted(`· REQ ids ${grown.reqRange[0]}…${grown.reqRange[1]} reserved`)
            ) +
            ui.info("DRAFTING.md names the new range; nothing the agent wrote was changed.") +
            ui.next(`specgate propose --from-brief ${opts.module}`, "check the draft again")
        );
      }
      if (!opts.agent) return;
    }
    if (opts.agent) return this.withAgent(opts, projectDir, brief.rel, []);
    this.report(opts, projectDir, brief.rel);
  }

  /** Hand the guide to the agent, undo what it writes elsewhere, then check. */
  private withAgent(
    opts: DraftOptions,
    projectDir: string,
    brief: string,
    created: string[]
  ): void {
    const io: AgentIo = this.io(opts.json);
    const changeId = `draft-${opts.module}`;
    const guide = readIf(path.join(projectDir, CHANGES, changeId, "DRAFTING.md")) || "";
    const agent = withWritePermission(opts.agent);
    if (!opts.json) {
      process.stdout.write(
        ui.header(`${this.verb} ${opts.module}`, brief) +
          (created.length ? ui.ok(`Draft ${changeId} opened, linked to ${brief}.`) : "") +
          agentLine(agent.command, `is drafting ${opts.module}`, agent.added)
      );
    }
    // REQ-485: the reviewer's open notes go to the agent, and the draft as it
    // was is kept to tell which of them the agent then changed.
    const given = reviewNoteList(projectDir, changeId).filter((n) => n.state === "open");
    const before = deltaTexts(projectDir, changeId);
    const run = runConfinedAgent({
      projectDir,
      changeId,
      command: agent.command,
      prompt:
        draftingPrompt(opts.module, changeId, guide) +
        openFindings(projectDir, changeId, brief) +
        notesPrompt(given),
      showOutput: !opts.json,
    });
    if (run.problem === "no_git") {
      io.fail({ draft: null }, [
        error("draft_agent_needs_git", "--agent needs a git repository.", {
          fix:
            "Git is how Specgate finds what the agent wrote and undoes anything outside the draft. " +
            "Run `git init`, then `specgate propose --from-brief " +
            opts.module +
            ' --agent "…"` again — or paste the prompt into your agent yourself.',
        }),
      ]);
    }
    if (run.reverted.length > 0 && !opts.json) {
      process.stdout.write(
        "\n" +
          ui.warn(
            `${sym.undo} Undone — the agent wrote outside the draft: ${run.reverted.join(", ")}${run.kept ? ` (what they held is kept in ${run.kept})` : ""}`
          )
      );
    }
    if (!run.ok) {
      io.fail({ draft: null }, [
        error("draft_agent_failed", `The agent ${run.detail}.`, {
          fix: `Check the command runs on its own, or paste this into your agent: ${pasteLine(opts.module)}`,
        }),
      ]);
    }
    const addressed = run.ok
      ? given
          .map((n) => ({
            id: n.id,
            changes: changesFor(n.requirement, before, deltaTexts(projectDir, changeId)),
          }))
          .filter((a) => a.changes.length > 0)
      : [];
    addressNotes(projectDir, changeId, addressed, new Date().toISOString().slice(0, 10));
    const done = addressed.map((a) => a.id);
    this.report(opts, projectDir, brief, run.reverted, true, {
      given: given.map((n) => n.id),
      addressed: done,
      open: reviewNoteList(projectDir, changeId)
        .filter((n) => n.state === "open")
        .map((n) => n.id),
    });
  }

  /** The checklist on `draft-<module>`, and what comes next. */
  private report(
    opts: DraftOptions,
    projectDir: string,
    brief: string,
    reverted: string[] = [],
    afterAgent = false,
    given?: NotesGiven
  ): void {
    const io: AgentIo = this.io(opts.json);
    const changeId = `draft-${opts.module}`;
    const status = moduleStatus(projectDir, opts.module, brief);
    const notes = notesOf(projectDir, changeId, given);
    // The agent's own output is long and ends just above this: a rule marks
    // where Specgate takes over again, so the next step is not lost in it (#105).
    if (afterAgent && !opts.json) process.stdout.write(ui.rule());
    if (status.state === "not written") {
      io.emit(
        {
          draft: {
            module: opts.module,
            change: changeId,
            state: status.state,
            brief,
            prompt: pasteLine(opts.module),
            next: `specgate propose --from-brief ${opts.module}`,
            ...(notes ? { notes } : {}),
          },
        },
        () =>
          process.stdout.write(
            (afterAgent ? "\n" : ui.header(`${this.verb} ${opts.module}`, brief)) +
              (afterAgent
                ? ui.fail("The agent ran, but the draft is still the placeholder.") +
                  ui.fix(NO_WRITE_HINT) +
                  "\n"
                : "  The draft is still the placeholder. Have your agent write it:\n\n" +
                  ui.quote(pasteLine(opts.module)) +
                  ui.next(
                    `specgate propose --from-brief ${opts.module} --agent "claude -p"`,
                    "or let Specgate call it"
                  ))
          )
      );
      process.exitCode = 1;
      return;
    }
    const result = draftReport(projectDir, changeId, brief, opts.maxRequirements);
    if ("failure" in result) {
      io.fail({ draft: null }, [result.failure]);
      return;
    }
    const report = result.report;
    const diags = [...report.status, ...skippedNotes(report)];
    const errors = errorCount(report.status);
    // Ready: reviewed, then its requirements are applied one by one, and the
    // change is archived once they are all delivered (ADR-0035).
    const next = errors === 0 ? "specgate apply" : `specgate propose --from-brief ${opts.module}`;
    io.emit(
      {
        draft: {
          module: opts.module,
          change: changeId,
          state: errors === 0 ? "ready" : "drafting",
          brief,
          requirements: report.requirements,
          scenarios: report.scenarios,
          skipped: report.skipped,
          reverted,
          next,
          ...(notes ? { notes } : {}),
        },
        status: diags,
      },
      () => {
        const out = process.stdout;
        out.write(afterAgent ? "\n" : ui.header(`${this.verb} ${opts.module}`, brief));
        writeFindings(report, diags);
        if (notes) writeNotes(notes);
        const dir = `${CHANGES.split(path.sep).join("/")}/${changeId}`;
        const steps: Array<string | [string, string]> = [];
        if (errors === 0) {
          out.write(`${diags.length ? "\n" : ""}` + ui.ok(ui.bold("Ready to review")));
          steps.push(
            `Read ${dir}/specs/ with whoever knows the business`,
            fs.existsSync(path.join(projectDir, CHANGES, changeId, "questions.md"))
              ? `Answer what you can in ${dir}/questions.md`
              : `Check ${dir}/assumptions.md, if the agent wrote one`,
            [
              `specgate change approve ${changeId}`,
              "you, at your terminal, once it reads right — apply waits for it",
            ],
            ["specgate apply", "its requirements, one at a time; then specgate archive " + changeId]
          );
          const after = nextModuleAfter(projectDir, brief, opts.module);
          steps.push(
            after
              ? [`specgate propose --from-brief ${after}`, "the next module of the brief"]
              : ["specgate status", "every module drafted: what to build first"]
          );
        } else {
          out.write(
            "\n" +
              ui.fail(
                `${ui.bold(`${errors} finding(s) to fix`)} ${ui.muted("— each says how; DRAFTING.md has the formats")}`
              )
          );
          steps.push(
            [
              `specgate propose --from-brief ${opts.module} --agent "claude -p"`,
              "your agent fixes them — or fix them yourself",
            ],
            [next, "again, until it says Ready to review"]
          );
        }
        const progress = briefLine(projectDir, brief);
        if (progress) out.write(`\n  ${c.bold}Brief${c.reset}  ${progress}\n`);
        out.write(ui.steps("What now", steps));
      }
    );
    process.exitCode = errors === 0 ? 0 : 1;
  }

  // ── specgate draft --check <id> ─────────────────────────────────────────────

  private check(opts: DraftOptions): void {
    const io: AgentIo = this.io(opts.json);
    const projectDir = resolveProjectDir(opts.projectDir);
    const result = draftReport(projectDir, opts.check, opts.brief, opts.maxRequirements);
    if ("failure" in result) {
      io.fail({ draft: null }, [result.failure]);
      return;
    }
    const report = result.report;
    const status = [...report.status, ...skippedNotes(report)];
    const errors = errorCount(report.status);

    io.emit(
      {
        draft: {
          change: opts.check,
          requirements: report.requirements,
          scenarios: report.scenarios,
          skipped: report.skipped,
        },
        status,
      },
      () => {
        const out = process.stdout;
        out.write(ui.header(`${this.verb} --check ${opts.check}`));
        writeFindings(report, status);
        const skipped = report.skipped.length;
        out.write(
          errors === 0
            ? `\n  ✔  Ready to review${skipped ? ` (${skipped} rule(s) did not run — see above)` : ""}.\n`
            : `\n  ✖  ${errors} finding(s) to fix before review.\n`
        );
      }
    );
    process.exitCode = errors === 0 ? 0 : 1;
  }
}

function skippedNotes(report: ReturnType<typeof checkDraft>) {
  return report.skipped.map((s) =>
    info("draft_rule_skipped", `${s.rule} did not run: ${s.why}.`, {
      fix: "Pass --brief <file>, with actors and their surfaces in its front matter for D3.",
    })
  );
}

/** Which review notes a run gave the agent, which it addressed, which are open (REQ-485). */
interface NotesGiven {
  given: string[];
  addressed: string[];
  open: string[];
}

/** What `draft.notes` says: what this run gave, or — without an agent — the notes still open. */
function notesOf(projectDir: string, changeId: string, given?: NotesGiven): NotesGiven | null {
  if (given) return given;
  const notes = reviewNoteList(projectDir, changeId);
  if (notes.length === 0) return null;
  return {
    given: [],
    addressed: [],
    open: notes.filter((n) => n.state === "open").map((n) => n.id),
  };
}

function writeNotes(notes: NotesGiven): void {
  const out = process.stdout;
  if (notes.given.length) {
    out.write(
      ui.info(
        `The agent was given ${notes.given.length} requested change(s): ${notes.given.join(", ")}; ` +
          `${notes.addressed.length ? `addressed ${notes.addressed.join(", ")}` : "it changed none of them"}.`
      )
    );
  }
  if (notes.open.length) {
    out.write(
      ui.info(
        `${notes.open.length} requested change(s) still open: ${notes.open.join(", ")} ${ui.muted("— specgate change show <id>")}`
      )
    );
  }
}

/** The deltas of a change, each with its path relative to the project. */
function deltaTexts(projectDir: string, changeId: string): Array<{ file: string; source: string }> {
  const specs = path.join(projectDir, CHANGES, changeId, "specs");
  return specFiles(specs).map((rel) => ({
    file: [CHANGES.split(path.sep).join("/"), changeId, "specs", rel].join("/"),
    source: fs.readFileSync(path.join(specs, rel), "utf8"),
  }));
}

/** The open review notes, for the agent's prompt (REQ-485). */
export function notesPrompt(notes: ReviewNote[]): string {
  if (notes.length === 0) return "";
  return (
    "\n\n---\n\n## The person reviewing this draft asked for these changes\n\n" +
    "Make each of them in the draft. Edit the draft as it is: do not start it over, and change " +
    "nothing else.\n\n" +
    notes
      .map(
        (n) =>
          `- ${n.id}, ${n.requirement ? `on ${n.requirement}` : "on the whole draft"}: ${n.text}`
      )
      .join("\n") +
    "\n"
  );
}

function writeFindings(report: ReturnType<typeof checkDraft>, status: Diagnostic[]): void {
  const out = process.stdout;
  out.write(
    `  ${c.bold}${report.requirements}${c.reset} requirement(s) ${ui.muted(sym.bullet)} ` +
      `${c.bold}${report.scenarios}${c.reset} scenario(s)\n\n`
  );
  for (const d of status) {
    const line = `${ui.muted(d.code)}  ${d.message}`;
    out.write(d.severity === "error" ? ui.fail(line) : ui.info(line));
    if (d.fix && d.severity === "error") out.write(ui.fix(d.fix));
  }
}

/** `--form` in the terminal: the fields and their lines; `--json` has each card's. */
function writeForm(verb: string, answer: BriefFormAnswer): void {
  const out = process.stdout;
  const f = answer.form;
  out.write(ui.header(`${verb} --form`, f.brief));
  if (!f.exists) {
    out.write(ui.info(`There is no ${f.brief} yet: a form written with --form <file> creates it.`));
    return;
  }
  if (f.written !== undefined) {
    out.write(
      f.written
        ? ui.ok(`Wrote the form into ${f.brief}; every other line is as it was.`)
        : ui.ok(`Nothing changed: ${f.brief} is as it was.`)
    );
  }
  const at = (line: number | null) => ui.muted(line === null ? "—" : `line ${line}`);
  out.write(
    ui.kv(
      "Product",
      `${f.frontMatter.product.value || ui.muted("(none)")}  ${at(f.frontMatter.product.line)}`,
      10
    )
  );
  out.write(
    ui.kv(
      "Surfaces",
      `${f.frontMatter.surfaces.value.join(", ") || ui.muted("(none)")}  ${at(f.frontMatter.surfaces.line)}`,
      10
    )
  );
  out.write(
    ui.kv(
      "Actors",
      `${f.frontMatter.actors.value.map((a) => a.name).join(", ") || ui.muted("(none)")}  ${at(f.frontMatter.actors.line)}`,
      10
    )
  );
  out.write("\n" + ui.section("Modules"));
  out.write(
    ui.table(
      f.modules.map((m) => [
        m.key,
        ui.muted(
          `${m.rules.length} rule(s) · ${m.examples.length} example(s) · ${m.questions.length} question(s)  ${m.line === null ? "no section" : `line ${m.line}`}`
        ),
      ])
    )
  );
  const errors = answer.status.filter((d) => d.severity === "error").length;
  out.write(
    "\n" +
      ui.info(
        `${answer.status.length} finding(s), ${errors} error(s) ${ui.muted("— --json gives every field with its line")}`
      )
  );
}

/** The brief rules' findings: code, the module they are about, message, fix. */
function writeBriefFindings(findings: readonly Diagnostic[]): void {
  const out = process.stdout;
  for (const d of findings) {
    const where = d.target ? `${ui.bold(d.target)}  ` : "";
    const line = `${ui.muted(d.code)}  ${where}${d.message}`;
    out.write(
      d.severity === "error"
        ? ui.fail(line)
        : d.severity === "warning"
          ? ui.warn(line)
          : ui.info(line)
    );
    if (d.fix) out.write(ui.fix(d.fix));
  }
}

/** Open drafts other than `except` whose deltas hold no requirement yet (REQ-197). */
function unwrittenDrafts(projectDir: string, except: string): string[] {
  return listChangeIds(projectDir).filter((change) => {
    if (!change.startsWith("draft-") || change === except) return false;
    return !listDeltas(projectDir, change).some((d) =>
      /^###\s+Requirement:\s+REQ-\d+\s+[—–-]\s+[^<\s]/m.test(fs.readFileSync(d.file, "utf8"))
    );
  });
}

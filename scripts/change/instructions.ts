#!/usr/bin/env node
// specgate:allow-placeholders — the templates it hands out contain {{VAR}} tokens.

/**
 * `change instructions <artifact>` — everything needed to write one artefact.
 *
 * The single context engine. Before this existed, `harness run` assembled its
 * own prompt, the MCP server had its own idea of what an agent needs to know,
 * and a slash command had nothing at all. Three answers to one question is two
 * too many: when the delta grammar changes, only one of them gets updated.
 *
 * Everything that drives an agent — slash commands, the harness, MCP, the VS
 * Code extension — consumes this. It is deliberately data, not prose: the
 * caller decides how to render it.
 */

import {
  LAYERED_SCHEMA,
  templateDiscover,
  templateLayeredDesign,
  templateLayeredTasks,
} from "../../packages/core/src/domain/ChangeLayers";
import * as fs from "node:fs";
import { spawnSync } from "node:child_process";
import * as path from "node:path";

import { resolveProjectDir } from "../lib/project-root";
import { error, errorMessage } from "../lib/diagnostics";
import { agentIo, wantsJson, EXIT, AgentIo } from "../lib/agent";
import {
  paths,
  listChangeIds,
  listDeltas,
  readConfig,
  CAPABILITIES_DIR,
} from "../../packages/core/src/infrastructure/ChangeWorkspace";
import type { ChangeConfig } from "../../packages/core/src/infrastructure/ChangeWorkspace";
import { artifactState, artifactsFor, ARTIFACTS } from "./artifacts";
import { BUILT_IN } from "../schema/registry";
import { openChanges } from "../plugin/project-state";
import type { SchemaArtifact } from "../schema/registry";

/** Renders one artefact's skeleton for a change. */
export type ArtifactTemplate = (changeId: string, projectDir: string) => string;

/** A pseudo-artefact: a stage to carry out rather than a file to write. */
export interface Stage {
  summary: string;
  rules: string[];
  /** May hold `<id>`, replaced with the change id. */
  nextCommand: string;
}

/**
 * What `change instructions` hands an agent. A stage carries a `summary`; an
 * artefact carries where it goes, where it stands, and its template.
 */
export interface Instructions {
  change: string;
  artifact: string;
  kind: "stage" | "artifact";
  summary?: string;
  outputPath?: string | null;
  state?: string;
  requires?: string[];
  unlocks?: string[];
  template?: string | null;
  rules: string[];
  context: InstructionContext;
  nextCommand: string;
}

/**
 * The rules an agent gets wrong when it is not told them. Each one exists
 * because the validator rejects the alternative — these are not style
 * preferences, they are the grammar.
 */
export const DELTA_RULES = [
  "Write only what changes. A delta is not a copy of the spec.",
  "Use exactly these section headings: `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`.",
  "`MODIFIED` replaces the whole requirement block — it does not merge scenario by scenario.",
  "Every requirement body must state an obligation with SHALL, MUST, SHOULD or MAY, or validation reports `no_rfc2119_keyword`.",
  "Scenario steps are plain `- GIVEN` / `- WHEN` / `- THEN` bullets. `- **GIVEN**` is not read as a step (`scenario_not_gherkin`) and `change approve` refuses it: the keyword has to start the line.",
  "Every requirement needs at least one scenario.",
  "The optional `<!-- specgate:trace uc=… cmd=… agg=… evt=… feature=… -->` comment is the bridge to the DDD matrix. Without it the requirement still archives, with `-` in those columns.",
];

const PROPOSAL_RULES = [
  "State the problem, not the solution. The approach belongs in one paragraph; technical detail belongs in design.md.",
  "Say what is out of scope. A proposal that excludes nothing has not been thought about.",
];

const TASKS_RULES = [
  "Tasks are checkboxes. `specgate archive` refuses to run while any are unchecked, unless --force.",
  "One task per reviewable unit of work, not one per file touched.",
];

const DESIGN_RULES = [
  "Only for `--full` rigor. At `--lite` this artefact is skipped, not missing.",
  "Record the decision and the alternatives rejected. If it is a decision the project will be asked about later, it wants an ADR instead.",
];

// ADR-0044: the layers of a `layered` change, each with its owner.
const DISCOVER_RULES = [
  "Owner: product. The business context, the use case and the acceptance criteria — what and why, never how.",
  "Number each criterion `- AC-1: …` under `## Acceptance criteria`: the design must answer every one.",
  "No technology: frameworks, databases, APIs and queues belong in design.md (`layer_discover_technical`).",
  "Once agreed, the story stays put: rewriting it during the design is reported (`layer_discover_rewritten`).",
  "What the request leaves open goes under `## Open points`: `- Q: …` for the person who approves, or `- Assumed: …`, which they are shown — never a decision you make in the code. Left empty, `change approve` refuses the change (`open_points_unwritten`).",
];

const LAYERED_DESIGN_RULES = [
  "Owner: the architect. Modules, mechanisms, channels, and the ADRs this touches.",
  "Name each acceptance criterion of discover.md where it is answered (`AC-1 — …`), or validation reports `layer_design_misses_criterion`.",
  // REQ-390: the specs are written before the design, and the harness reads the traces.
  "What this design decides a requirement needs from another repository — `depends=<repo>:REQ-NNN`, `api=<repo>:<file>#<operationId>` for an operation of another repository's contract (REQ-406) — goes into that requirement's `<!-- specgate:trace … -->` in the delta under `specs/` as well: the harness orders the parts and checks the contracts from the traces, never from design.md (`layer_design_dependency_untraced`).",
];

const LAYERED_TASKS_RULES = [
  "Owner: the developer. Each task is verifiable and names the requirement it delivers (`REQ-NNN`).",
  "The specification tasks under `## 1. Specification` are the process and need no requirement.",
];

const ARTIFACT_RULES: Record<string, string[]> = {
  discover: DISCOVER_RULES,
  proposal: PROPOSAL_RULES,
  specs: DELTA_RULES,
  design: DESIGN_RULES,
  tasks: TASKS_RULES,
};

// REQ-351: what approval and the harness will ask of each requirement, said
// to whoever writes them — an agent left them out (truck-flote, MS-10, MS-9).
const LAYERED_DELTA_RULES = [
  ...DELTA_RULES,
  "Every requirement's `<!-- specgate:trace … -->` carries `kind=` (functional, non-functional or business-rule) and `actor=` (who uses it): `change approve` refuses a requirement without them, and `change validate` says so (`change_not_approvable`).",
  // REQ-416: a rule that cites a law was refused at approval (truck-flote, MS8-1).
  "A `kind=business-rule` requirement that cites a law, regulation, standard or contract carries a `Source:` line naming it — the act and its articles, or a link (`Source: Regulation (EC) No 561/2006, Articles 6 and 7`): `change approve` refuses it without one (`D5_unsourced_rule`).",
  "Give each requirement a feature file of its own (`feature=features/<capability>/<REQ-NNN>.feature`): one feature file per requirement, or archiving replaces one's scenarios with another's (`change_feature_shared`).",
];

/** A layered change's own rules and templates for the layers it shares with 0.27. */
const LAYERED_RULES: Record<string, string[]> = {
  specs: LAYERED_DELTA_RULES,
  design: LAYERED_DESIGN_RULES,
  tasks: LAYERED_TASKS_RULES,
};
const LAYER_TEMPLATES: Record<string, (changeId: string) => string> = {
  discover: (id) => templateDiscover(id),
  design: (id) => templateLayeredDesign(id),
  tasks: () => templateLayeredTasks(),
};

/** Pseudo-artefacts: not files to write, but stages to carry out. */
export const STAGES: Record<string, Stage> = {
  apply: {
    summary: "Implement the change: write the tests first, then the code.",
    rules: [
      "Only once a person approved the change: before that, write no test and no code — what the request leaves open is a question in the delta or discover.md, never a decision in the code.",
      "Write one requirement at a time — its test, then its code — running only the tests it touches. `specgate status` is the queue.",
      "The scenario in the delta is the acceptance criterion — implement to it, not around it.",
      "Write the test first and mention the requirement's REQ-NNN in it — that mention is the link.",
      "Once the change's requirements are written, deliver them together: `specgate apply REQ-NNN` takes several, as in `specgate apply REQ-031 REQ-032 REQ-033`. It runs the gate and the whole suite once for all, and writes nothing of one that fails — not a `check` after each.",
      "Do not edit `docs/specs/traceability.md` by hand — it is generated (`specgate matrix`, and `specgate check` refreshes it).",
    ],
    nextCommand: "specgate check",
  },
  archive: {
    summary: "Merge the change into the spec tree once its requirements are applied.",
    rules: [
      "Every requirement the change adds or modifies must be applied (Implemented), and every task checked, or archive refuses.",
      "Preview with `--dry-run`: it lists the specs and matrix rows that will move.",
      "Archiving inserts the traceability rows and materialises the proposed feature files. It is not a file move.",
      "A person runs archive, after reviewing the change: the spec and its code merge together.",
    ],
    nextCommand: "specgate archive <id> --dry-run",
  },
};

/** What writing this artefact unblocks, derived from the graph rather than restated. */
export function unlockedBy(artifactId: string, artifacts?: readonly SchemaArtifact[]): string[] {
  return (artifacts || ARTIFACTS)
    .filter((a) => (a.requires || []).includes(artifactId))
    .map((a) => a.id);
}

function readIfExists(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

/**
 * The facts an artefact's instructions are rendered against — the project's
 * stack, what already exists, and where the change currently stands.
 */
export interface InstructionContext {
  stack?: string;
  /** The change's proposal, for every artefact after it. */
  proposal?: string;
  /** The `[first, last]` REQ ids reserved for the change. */
  reservedReqRange?: string[];
  [key: string]: string | string[] | number | undefined;
}

/** The project's declared stack, so an agent does not invent one. */
function projectContext(projectDir: string): InstructionContext {
  // AGENTS.md is the agent contract (ADR-0031); AI_RULES.md when it is the only one.
  const agentsMd = readIfExists(path.join(projectDir, "AGENTS.md"));
  const rules = agentsMd || readIfExists(path.join(projectDir, "AI_RULES.md"));
  const context: InstructionContext = {};
  if (rules) {
    // `- Stack: …` on its own line (AI_RULES.md), or `Stack: … · API: … ·
    // Testing: …` on one (AGENTS.md): a field ends at the line or at a `·`.
    const field = (name: string) => {
      const m = new RegExp(`(?:^|·)\\s*-?\\s*\\**${name}:?\\**:?\\s*([^·\\n]+)`, "m").exec(rules);
      return m ? m[1].trim() : null;
    };
    const stack = field("Stack");
    if (stack) context.stack = stack;
    const testing = field("Testing");
    if (testing) context.testing = testing;
    context.rulesFile = agentsMd ? "AGENTS.md" : "AI_RULES.md";
  }
  const capabilities = path.join(projectDir, CAPABILITIES_DIR);
  if (fs.existsSync(capabilities)) {
    context.existingCapabilities = fs
      .readdirSync(capabilities, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  }
  return context;
}

export function buildInstructions(
  projectDir: string,
  artifact: string,
  changeId: string,
  templates: Record<string, ArtifactTemplate>
): Instructions {
  const p = paths(projectDir);
  const stage = STAGES[artifact];
  const config = readConfig(projectDir, changeId);
  const artifacts = artifactsFor(projectDir, config);
  const states = artifactState(projectDir, changeId, config);
  const state = states.find((s) => s.id === artifact);

  const context: InstructionContext = { ...projectContext(projectDir) };
  // The Discover (a 0.27 change's proposal) is the intent every later
  // artefact has to stay faithful to.
  const proposal =
    readIfExists(path.join(p.change(changeId), "discover.md")) ||
    readIfExists(path.join(p.change(changeId), "proposal.md"));
  if (proposal && artifact !== "proposal" && artifact !== "discover") context.proposal = proposal;
  if (Array.isArray(config.req_range) && config.req_range.length === 2) {
    context.reservedReqRange = config.req_range;
  }
  context.rigor = config.rigor;
  context.schema = config.schema || "spec-driven";
  const layered = config.schema === LAYERED_SCHEMA;
  context.deltasWritten = listDeltas(projectDir, changeId).length;

  if (stage) {
    return {
      change: changeId,
      artifact,
      kind: "stage",
      summary: stage.summary,
      rules: stage.rules,
      context,
      nextCommand: stage.nextCommand.replace("<id>", changeId),
    };
  }

  return {
    change: changeId,
    artifact,
    kind: "artifact",
    outputPath: state ? state.outputPath : null,
    state: state ? state.status : "unknown",
    requires: state ? state.requires : [],
    unlocks: unlockedBy(artifact, artifacts),
    template:
      layered && LAYER_TEMPLATES[artifact]
        ? LAYER_TEMPLATES[artifact](changeId)
        : templates[artifact]
          ? templates[artifact](changeId, projectDir)
          : null,
    rules: (layered && LAYERED_RULES[artifact]) || ARTIFACT_RULES[artifact] || [],
    context,
    nextCommand: `specgate change validate ${changeId}`,
  };
}

/** The default vocabulary. A project schema may add to it — see knownFor(). */
export const KNOWN = [...ARTIFACTS.map((a) => a.id), ...Object.keys(STAGES)];

/** Every artefact id any built-in schema declares, for the pre-check. */
const ANY_KNOWN = [
  ...new Set(Object.values(BUILT_IN).flatMap((s) => s.artifacts.map((a) => a.id))),
  ...Object.keys(STAGES),
];

/** What this project actually recognises, once its schema is resolved. */
export function knownFor(projectDir: string, config: ChangeConfig): string[] {
  return [...artifactsFor(projectDir, config).map((a) => a.id), ...Object.keys(STAGES)];
}

function usage() {
  process.stdout.write(
    "Usage:\n" +
      `  specgate change instructions [<${KNOWN.join("|")}>] [<change-id>] [--json]\n\n` +
      "Everything needed to write one artefact of a change: the template, the\n" +
      "rules the validator enforces, the project's declared stack, and what\n" +
      "writing it unblocks. The single context engine behind the slash commands,\n" +
      "the harness and the MCP server. With no artefact named, every one the\n" +
      "change uses, in one answer. With no change named, the only open one, or\n" +
      "the only one not yet delivered.\n"
  );
}

export function main(argv: string[], templates: Record<string, ArtifactTemplate>): void {
  const args = argv.filter((a) => a !== "--json");
  const io: AgentIo = agentIo(wantsJson(argv));
  const NULL_SHAPE = { instructions: null };

  if (args.includes("--help") || args.includes("-h")) {
    usage();
    process.exit(EXIT.OK);
  }

  // faster-delivery REQ-966: with no artefact named — or only the change —
  // every instruction of the change comes at once; one call, not one per file.
  let artifact: string | null = args[0] && !args[0].startsWith("-") ? args[0] : null;
  let firstPositional = 1;
  if (artifact && !ANY_KNOWN.includes(artifact) && artifact !== "proposal") {
    // `instructions <change-id>`: the change, every instruction.
    const at = args.indexOf("--project-dir");
    try {
      if (
        listChangeIds(resolveProjectDir(at >= 0 && args[at + 1] ? args[at + 1] : ".")).includes(
          artifact
        )
      ) {
        artifact = null;
        firstPositional = 0;
      }
    } catch {
      /* not in a project: the typo check below says so */
    }
  }
  if (!artifact && args[0] && args[0].startsWith("-")) firstPositional = 0;

  // A cheap typo check against every artefact any built-in schema declares.
  // The precise, schema-specific check happens once the change is resolved —
  // but running only that one turns `instructions nonsense` in a project with
  // no changes into "no active change", which hides the real mistake.
  if (artifact && !ANY_KNOWN.includes(artifact)) {
    io.usage(NULL_SHAPE, [
      error("artifact_unknown", `Unknown artefact: ${artifact}.`, {
        target: artifact,
        fix: `Use one of: ${ANY_KNOWN.join(", ")}.`,
      }),
    ]);
  }
  // Split flags from positionals in one pass — `--project-dir <path>` takes a
  // value, so a naive filter on "starts with -" leaves the path behind as a
  // positional and it gets read as a change id.
  const positional: string[] = [];
  let projectDirArg = ".";
  for (let i = firstPositional; i < args.length; i++) {
    if (args[i] === "--project-dir" && args[i + 1]) {
      projectDirArg = args[++i];
    } else if (!args[i].startsWith("-")) {
      positional.push(args[i]);
    }
  }

  let projectDir;
  try {
    projectDir = resolveProjectDir(projectDirArg);
  } catch (err) {
    io.usage(NULL_SHAPE, [
      error("project_not_found", errorMessage(err), {
        fix: "Run from inside a spec-driven project, or pass --project-dir.",
      }),
    ]);
  }

  const ids = listChangeIds(projectDir);
  const changeId = positional[0] || (ids.length === 1 ? ids[0] : undelivered(projectDir, ids));

  if (!changeId && !artifact) {
    // No artefact named and no change to answer for: name one, or open one.
    io.usage(NULL_SHAPE, [
      error(
        "artifact_required",
        ids.length === 0
          ? "No active changes, and no artefact named."
          : `Several active changes, none to choose — name an artefact and the change: ${ids.join(", ")}.`,
        {
          fix:
            ids.length === 0
              ? "Open one first: specgate propose <id>"
              : `specgate change instructions <${KNOWN.join("|")}> <change-id>`,
        }
      ),
    ]);
  }
  if (!changeId) {
    io.fail(NULL_SHAPE, [
      error(
        ids.length === 0 ? "no_active_change" : "change_ambiguous",
        ids.length === 0
          ? "No active changes."
          : `Several active changes — name the one you mean: ${ids.join(", ")}.`,
        {
          fix:
            ids.length === 0
              ? "Open one first: specgate propose <id>"
              : `specgate change instructions ${artifact ? `${artifact} ` : ""}<change-id>`,
        }
      ),
    ]);
  }
  if (!ids.includes(changeId)) {
    io.fail(NULL_SHAPE, [
      error("change_not_found", `Change "${changeId}" does not exist.`, {
        target: changeId,
        fix: ids.length ? `Active changes: ${ids.join(", ")}.` : "Open one: specgate propose <id>",
      }),
    ]);
  }

  // Which artefact names are valid depends on the change's schema — `bdd-first`
  // recognises `feature`, `spec-driven` does not. So this check waits until the
  // change is resolved rather than using the default vocabulary.
  const config = readConfig(projectDir, changeId);
  const known = knownFor(projectDir, config);
  if (!artifact) {
    const all = everyInstruction(projectDir, changeId, config, templates);
    io.emit({ instructions: null, all }, () => all.forEach(renderHuman));
    process.exit(EXIT.OK);
  }
  // REQ-966: a layered change's proposal is its Discover.
  if (artifact === "proposal" && !known.includes("proposal") && known.includes("discover")) {
    artifact = "discover";
  }
  if (!known.includes(artifact)) {
    io.usage(NULL_SHAPE, [
      error("artifact_unknown", `Unknown artefact: ${artifact}.`, {
        target: artifact,
        fix: `This change follows the "${readConfig(projectDir, changeId).schema || "spec-driven"}" schema. Use one of: ${known.join(", ")}.`,
      }),
    ]);
  }

  const instructions = buildInstructions(projectDir, artifact, changeId, templates);
  io.emit({ instructions }, () => renderHuman(instructions));
  process.exit(EXIT.OK);
}

/**
 * faster-delivery REQ-966: with several open changes, the one the agent is on —
 * the change named like the git branch, else the only one not yet delivered,
 * else the one not yet delivered changed last. Instructions only read, and the
 * answer names the change, so a guess costs nothing; null when none is open.
 */
function undelivered(projectDir: string, ids: string[]): string | null {
  const branch = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
    cwd: projectDir,
    encoding: "utf8",
  });
  const onBranch = branch.status === 0 ? branch.stdout.trim().replace(/^.*\//, "") : "";
  if (onBranch && ids.includes(onBranch)) return onBranch;
  const open = openChanges(projectDir).filter(
    (ch) => ids.includes(ch.id) && (ch.requirements.length === 0 || ch.pending.length > 0)
  );
  if (open.length === 0) return null;
  const changed = (id: string) => {
    let latest = 0;
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else latest = Math.max(latest, fs.statSync(full).mtimeMs);
      }
    };
    walk(paths(projectDir).change(id));
    return latest;
  };
  return open.map((ch) => ({ id: ch.id, at: changed(ch.id) })).sort((a, b) => b.at - a.at)[0].id;
}

/** Every artefact the change still uses, then the stage after them: one answer (REQ-966). */
export function everyInstruction(
  projectDir: string,
  changeId: string,
  config: ChangeConfig,
  templates: Record<string, ArtifactTemplate>
): Instructions[] {
  const states = artifactState(projectDir, changeId, config);
  const ids = states.filter((st) => st.status !== "skipped").map((st) => st.id);
  return [...ids, "apply"].map((id) => buildInstructions(projectDir, id, changeId, templates));
}

function renderHuman(ins: Instructions): void {
  const out: string[] = [];
  out.push(`\n  ${ins.artifact} — ${ins.change}\n`);
  if (ins.summary) out.push(`  ${ins.summary}\n`);
  if (ins.outputPath) out.push(`  write to: ${ins.outputPath}  (${ins.state})`);
  if (ins.unlocks && ins.unlocks.length) out.push(`  unlocks:  ${ins.unlocks.join(", ")}`);
  if (ins.context.stack) out.push(`  stack:    ${ins.context.stack}`);
  if (ins.context.reservedReqRange) {
    out.push(`  REQ ids:  ${ins.context.reservedReqRange.join("…")}`);
  }
  if (ins.rules.length) {
    out.push("\n  Rules");
    for (const r of ins.rules) out.push(`    · ${r}`);
  }
  if (ins.template) {
    out.push("\n  Template\n");
    out.push(
      ins.template
        .split("\n")
        .map((l) => `    ${l}`)
        .join("\n")
    );
  }
  out.push(`\n  Next: ${ins.nextCommand}\n`);
  process.stdout.write(`${out.join("\n")}\n`);
}

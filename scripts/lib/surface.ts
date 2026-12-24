/**
 * The command surface of this CLI, declared once.
 *
 * Before this module the surface was described in five places that nothing
 * kept in step: the dispatch table and `usage()` in
 * `bin/specgate.ts`, the completion lists in
 * `scripts/completion.ts`, the JSON contract table in
 * `scripts/gen_agent_contract.ts`, the tool schemas in the MCP package, and
 * the literal command strings in `scripts/agents/commands.ts`. The drift was
 * not hypothetical: `harness init`, `change instructions`, `alm link` and
 * `alm status` all shipped without ever reaching the shell completion, and
 * the guard that was supposed to catch it only compared top-level names by
 * scraping the dispatcher with a regex.
 *
 * A command is one row here. Every consumer reads this module, so a command
 * that exists is completable, documented and contract-checked by
 * construction — or it is none of those, deliberately.
 *
 * Field guide:
 *
 *   name         The token the user types.
 *   script       Path segments under `dist/scripts/`, for the dispatcher.
 *   subcommands  Present when the command dispatches further.
 *   help         Present when the row earns its own line in `--help --all`.
 *   coreHelp     Present when the row is part of the narrowed daily surface.
 *   json         Present when the row speaks the ADR-0017 JSON contract.
 *
 * `json.key` is the document key the payload carries on success and that a
 * failure sets to null — the contract's rule 3. `json.flag` exists because
 * `harness run` spells the flag `--format json`, which predates the contract
 * and keeps working (rule 5).
 */

/**
 * Sections of `--help --all`, in the order they print. Declared here because
 * the order and the wording are editorial, not derivable.
 */
export const HELP_GROUPS = [
  { id: "core", title: "Core" },
  { id: "pack", title: "Packs" },
  { id: "specops", title: "SpecOps" },
  { id: "harness", title: "Harness" },
  { id: "dx", title: "Developer experience" },
];

/** Sections of the narrowed help, in the order they print. */
export const CORE_GROUPS = [
  { id: "start", title: "Start here" },
  { id: "daily", title: "Every day" },
  { id: "ci", title: "CI" },
];

interface HelpRow {
  group: string;
  icon: string;
  summary: string;
  /**
   * Position within the group. The daily surface reads as a sequence —
   * propose → apply → status → archive (ADR-0035) — which is neither
   * alphabetical nor the order the commands are declared in.
   */
  order?: number;
}

interface JsonContract {
  /** The document key the payload carries, and that a failure sets to null. */
  key: string;
  /** True when the command reports findings by exiting 1 (validate, doctor…). */
  gate: boolean;
  /** Positional signature, as the contract table spells it. */
  args?: string;
  /** Override for commands that predate `--json`. */
  flag?: string;
}

export interface Subcommand {
  name: string;
  script?: string[];
  /**
   * Index into argv where this row's own arguments begin. 2 by default — the
   * dispatcher eats the sub-command token. `pack lint` and `config set` parse
   * that token themselves, so theirs starts at 1.
   */
  argsFrom?: number;
  help?: HelpRow;
  json?: JsonContract;
  /**
   * Name of the MCP tool that fronts this command, when one does. The MCP
   * package builds and publishes on its own, so it cannot read this module at
   * runtime — the link is a declaration both sides make and a test compares.
   */
  mcp?: string | boolean;
  /**
   * The positional argument the MCP tool must declare, for a command with no
   * JSON contract to carry it (`json.args` does otherwise): `change new`'s id,
   * `req link`'s requirement. Without it the tool's schema named only
   * `projectDir`, and an agent had no way to know the id was required.
   */
  mcpArg?: string;
  /**
   * True when this command may write a path `WriteScope.DEFAULT_PROTECTED_PATHS`
   * protects — `spec.md`, `AI_RULES.md`, `features/**\/*.feature`,
   * `docs/specs/**`, `.specops.lock` or `harness.config.yaml`.
   *
   * These are the terms of the contract an agent is working *against*, so an
   * agent that can edit them can relax the scenario it cannot satisfy. The
   * harness has verified this since 0.7.0; the MCP server refuses the tool
   * outright, which is C10-04. `tests/unit/surface-registry.test.ts` fails when
   * a command writes one of those paths without saying so here.
   */
  editsContract?: boolean;
}

export interface Command {
  name: string;
  script?: string[];
  subcommands?: Subcommand[];
  help?: HelpRow;
  coreHelp?: HelpRow;
  json?: JsonContract;
  /**
   * Name of the MCP tool that fronts this command, when one does. The MCP
   * package builds and publishes on its own, so it cannot read this module at
   * runtime — the link is a declaration both sides make and a test compares.
   */
  mcp?: string | boolean;
  /**
   * The positional argument the MCP tool must declare, for a command with no
   * JSON contract to carry it (`json.args` does otherwise): `change new`'s id,
   * `req link`'s requirement. Without it the tool's schema named only
   * `projectDir`, and an agent had no way to know the id was required.
   */
  mcpArg?: string;
  /**
   * True when this command may write a path `WriteScope.DEFAULT_PROTECTED_PATHS`
   * protects — `spec.md`, `AI_RULES.md`, `features/**\/*.feature`,
   * `docs/specs/**`, `.specops.lock` or `harness.config.yaml`.
   *
   * These are the terms of the contract an agent is working *against*, so an
   * agent that can edit them can relax the scenario it cannot satisfy. The
   * harness has verified this since 0.7.0; the MCP server refuses the tool
   * outright, which is C10-04. `tests/unit/surface-registry.test.ts` fails when
   * a command writes one of those paths without saying so here.
   */
  editsContract?: boolean;
}

export const SURFACE: Command[] = [
  {
    name: "init",
    editsContract: true,
    script: ["init_project.js"],
    help: {
      group: "core",
      icon: "⚡",
      summary: "Adopt this repo if it has code, else scaffold one; --new forces a scaffold.",
    },
    coreHelp: {
      group: "start",
      order: 1,
      icon: "⚡",
      summary: "Start here: adopts a repo that has code, scaffolds one that does not.",
    },
  },
  {
    name: "adopt",
    editsContract: true,
    script: ["adopt_project.js"],
    help: {
      group: "core",
      icon: "🧱",
      summary: "Install SDD on an EXISTING repository (brownfield, non-invasive).",
    },
    // `init` does this in a repo that has code (phase 1); kept for scripts.
  },
  {
    // REQ-528 … REQ-530: a running system specified one module at a time.
    name: "reverse",
    editsContract: true,
    mcp: false,
    script: ["reverse.js"],
    help: {
      group: "core",
      icon: "🔁",
      summary:
        "Specify existing code, one module at a time: Draft requirements citing their source.",
    },
    json: { key: "reverse", gate: false, args: "[module]" },
  },
  {
    name: "onboard",
    script: ["onboard.js"],
    help: {
      group: "core",
      icon: "🧭",
      summary: "Read an existing repo and propose the capabilities its code implies.",
    },
    // `adopt` seeds the same proposals; kept for a read-only preview.
  },
  {
    name: "doctor",
    script: ["doctor.js"],
    help: {
      group: "core",
      icon: "🩺",
      summary: "Diagnose the project and environment; every finding ships a fix.",
    },
    json: { key: "doctor", gate: true },
  },
  {
    // Plumbing. Git calls this, not a person: `harness init` registers it as
    // the merge driver for docs/specs/traceability.md. It is on the surface so
    // the driver can be registered by name — the alternative was writing an
    // absolute path into .git/config, which is meaningless on any other clone.
    name: "merge-traceability",
    script: ["merge-traceability.js"],
    mcp: false,
    // No `help` block on purpose: git calls this, a person does not, so it is
    // a hidden command rather than a line in a menu nobody can act on.
  },
  {
    // Plumbing too: the merge driver for docs/specs/capabilities/*/spec.md.
    name: "merge-capability-spec",
    script: ["merge-capability-spec.js"],
    mcp: false,
  },
  {
    name: "status",
    script: ["status.js"],
    help: {
      group: "core",
      icon: "🧭",
      summary: "Daily dashboard: what is done, what is orphaned, what to do next.",
    },
    coreHelp: {
      group: "daily",
      order: 3,
      icon: "🧭",
      summary: "What is left, requirement by requirement, and the one command to run next.",
    },
    json: { key: "status", gate: false },
  },
  {
    name: "ci",
    subcommands: [
      {
        name: "init",
        script: ["ci_init.js"],
        help: {
          group: "core",
          icon: "🚦",
          summary: "Generate the spec gate for GitHub, GitLab, Azure, or Jenkins.",
        },
      },
      {
        name: "status",
        script: ["ci_status.js"],
        help: {
          group: "core",
          icon: "🚦",
          summary: "What the project's CI checks, and what it lacks.",
        },
      },
    ],
  },
  {
    name: "alm",
    script: ["alm", "cli.js"],
    subcommands: [
      {
        name: "sync",
        help: {
          group: "core",
          icon: "🎫",
          summary: "Sync REQs with Jira / Azure Boards (create, close, drift).",
        },
      },
      { name: "link" },
      { name: "status" },
      { name: "pull", editsContract: true, json: { key: "pulled", gate: false } },
      // REQ-309: an agent reads where a change stands, and moves its ticket there.
      { name: "phase", json: { key: "phase", gate: false, args: "<change>" } },
      {
        name: "move",
        mcpArg: "change",
        json: { key: "move", gate: false, args: "<change> [<phase>]" },
      },
      // Pushes a branch and opens a pull request: a person's step, not an MCP tool.
      { name: "pr", mcp: false },
    ],
  },
  {
    name: "check",
    script: ["check.js"],
    help: {
      group: "core",
      icon: "✅",
      summary: "The gate: validate --strict, then your tests — before you open a PR.",
    },
    coreHelp: {
      group: "ci",
      order: 1,
      icon: "✅",
      summary: "The gate in CI and before a pull request: specs, links, coverage, tests.",
    },
    json: { key: "check", gate: true, args: "[dir]" },
  },
  {
    name: "scenarios",
    // scenarios-run REQ-666: a requirement's scenarios run one by one, for the studio's margin.
    mcp: false,
    script: ["scenarios.js"],
    help: {
      group: "core",
      icon: "🧪",
      summary: "Run a requirement's scenarios one by one through bdd_cmd: which pass, which fail.",
    },
    json: { key: "scenarios", gate: true, args: "<REQ>" },
  },
  {
    name: "reproduce",
    // REQ-681..683: a bug is fixed only once it has been seen failing.
    mcp: false,
    script: ["reproduce.js"],
    help: {
      group: "core",
      icon: "🐞",
      summary:
        "Open a bug that must be seen red first; run it red, kept as evidence, before the fix.",
    },
    json: {
      key: "reproduce",
      gate: false,
      args: "<change-id> --capability <c> --title <t> | run <REQ>",
    },
  },
  {
    name: "evidence",
    // ADR-0047 REQ-803: what a flow did before the change, kept beside what apply keeps after.
    mcp: false,
    script: ["evidence.js"],
    help: {
      group: "core",
      icon: "📸",
      summary:
        "Keep a requirement's scenarios, run before its code, as its before: log, screenshots, video.",
    },
    json: { key: "evidence", gate: false, args: "before <REQ>… | <change-id>" },
  },
  {
    name: "map",
    // REQ-678: where each requirement lives, for a person and for an agent.
    mcp: false,
    script: ["map.js"],
    help: {
      group: "core",
      icon: "🗺️",
      summary:
        "Where each requirement lives: use case, route and address, feature, code and tests.",
    },
    json: { key: "map", gate: false, args: "[<REQ>] [--capability <c>]" },
  },
  {
    name: "eval",
    // REQ-686, REQ-687: a skill examined — the gate judges correct, the review good.
    mcp: false,
    script: ["eval.js"],
    help: {
      group: "core",
      icon: "🧪",
      summary:
        "Examine a skill: fixed tasks, runs in parallel, correct by the gate, good by the review.",
    },
    json: { key: "eval", gate: false, args: "<skill> [--runs <n>]" },
  },
  {
    name: "compat",
    // harness-compat REQ-711…REQ-716: the same exam for Claude Code, Codex and OpenCode, per level.
    mcp: false,
    script: ["compat.js"],
    help: {
      group: "core",
      icon: "🧩",
      summary:
        "The compatibility exam: each agent tool at each level of integration, judged by the gate.",
    },
    json: {
      key: "compat",
      gate: false,
      args: "run|report [--tool <t>] [--level <L>] [--runs <n>]",
    },
  },
  {
    name: "learn",
    // REQ-684, REQ-685: what keeps coming back, proposed as a rule a person approves.
    mcp: false,
    script: ["learn.js"],
    help: {
      group: "core",
      icon: "🧭",
      summary:
        "The lessons that keep coming back — review notes, failed gate stages — proposed as rules.",
    },
    json: { key: "learn", gate: false, args: "[promote <L> --title <rule>]" },
  },
  {
    name: "trust",
    // ADR-0046: each module's trust level and its evidence; a person's decision, not an MCP tool yet.
    mcp: false,
    script: ["trust.js"],
    help: {
      group: "core",
      icon: "🪜",
      summary: "How far an agent may go in each module, what it has earned, and its promotion.",
    },
    json: { key: "trust", gate: false, args: "[promote <capability>]" },
  },
  {
    name: "migrate",
    // REQ-325: a one-time move to 1.0 a person runs and reviews; not an MCP tool.
    mcp: false,
    script: ["migrate.js"],
    help: {
      group: "core",
      icon: "🧭",
      summary:
        "Move a 0.27 project to 1.0: open changes into three layers, a report of what is left.",
    },
    json: { key: "migrate", gate: false, args: "1.0 [--dry-run]" },
  },
  {
    name: "workspace",
    // ADR-0043: runs every member's own gate; a person's view, not an MCP tool yet.
    mcp: false,
    script: ["workspace.js"],
    help: {
      group: "core",
      icon: "🧩",
      summary:
        "The repositories of one product: status, check, a story across them, built and watched live (ADR-0043).",
    },
    json: { key: "workspace", gate: true, args: "<init|status|check|draft|propose|live|harness>" },
  },
  {
    name: "drift",
    // REQ-333: behaviour changed without a specification, for CI.
    mcp: false,
    script: ["drift.js"],
    help: {
      group: "core",
      icon: "🧭",
      summary: "Commits since the base that change code and name no requirement.",
    },
    json: { key: "drift", gate: true, args: "[dir]" },
  },
  {
    name: "contract",
    // REQ-336: OpenAPI and AsyncAPI contracts against the requirements citing them.
    mcp: false,
    script: ["contract.js"],
    help: {
      group: "core",
      icon: "📜",
      summary: "Contracts against requirements: uncited operations, missing ones.",
    },
    json: { key: "contract", gate: true, args: "check [dir]" },
  },
  {
    name: "quality",
    mcp: false,
    script: ["quality.js"],
    help: {
      group: "core",
      icon: "🔍",
      summary: "The quality and security checks of the gate: list, doctor, run (ADR-0040).",
    },
    json: { key: "quality", gate: false, args: "<list|doctor|run>" },
  },
  {
    name: "draft",
    script: ["draft.js"],
    help: {
      group: "core",
      icon: "📝",
      summary:
        "From your plan or brief to requirements, one module at a time — each draft checked against it.",
    },
    // Out of the short help: `propose --from-brief` is the same command (ADR-0035).
    json: { key: "draft", gate: true },
    mcp: false,
  },
  {
    name: "verify",
    script: ["verify.js"],
    help: {
      group: "core",
      icon: "🔎",
      summary: "Gate what OpenSpec calls done on tests that name each criterion (ADR-0030).",
    },
    json: { key: "verify", gate: true },
  },
  {
    name: "pet",
    script: ["pet.js"],
    help: {
      group: "dx",
      icon: "🐈",
      summary: "Gato, the cat that keeps the gate: the project's health as a pet.",
    },
    json: { key: "pet", gate: false },
    mcp: false,
  },
  {
    name: "matrix",
    editsContract: true,
    script: ["matrix.js"],
    help: {
      group: "core",
      icon: "🧮",
      summary: "Generate the matrix from spec.md, tags and tests; --check, --migrate.",
    },
    json: { key: "matrix", gate: true },
    mcp: false,
  },
  {
    name: "validate",
    script: ["validate_specs.js"],
    help: {
      group: "core",
      icon: "🔎",
      summary:
        "Check structure, traceability, Gherkin. --strict is the gate: TDD, links, scenarios, requirements and coverage.",
    },
    json: { key: "validation", gate: true, args: "<dir>" },
    mcp: "validate_project",
  },
  {
    name: "expand",
    editsContract: true,
    script: ["expand_domain_pack.js"],
    help: {
      group: "core",
      icon: "🧩",
      summary: "Apply a domain pack (local path or remote git tag).",
    },
  },
  {
    name: "plan",
    script: ["plan.js"],
    help: {
      group: "core",
      icon: "📋",
      summary: "List requirements that still need a test or implementation.",
    },
    // Not in the daily help: `status` lists the queue itself, and the short help
    // keeps to the four verbs (docs/specs/adr/0035-four-verbs-one-lifecycle.md).
    // `plan` keeps the full detail.
    json: { key: "plan", gate: false },
    mcp: "plan",
  },
  {
    name: "report",
    script: ["report.js"],
    help: {
      group: "core",
      icon: "📊",
      summary: "Spec-coverage dashboard as self-contained HTML (CI/Pages artifact).",
    },
    json: { key: "report", gate: false },
  },
  {
    name: "done",
    editsContract: true,
    script: ["done.js"],
    help: {
      group: "core",
      icon: "🏁",
      summary: "Mark a requirement Implemented — after the gate passes for it.",
    },
    // Out of the short help: `apply` is the same command (ADR-0035).
    json: { key: "requirement", gate: false, args: "<REQ>" },
    mcp: "mark_requirement_done",
  },
  {
    name: "new",
    editsContract: true,
    script: ["new.js"],
    help: {
      group: "core",
      icon: "✨",
      summary: "One requirement in one step: spec.md section, tagged scenario, matrix row.",
    },
    // REQ-107: in the short help as the first step only; daily work enters through propose (ADR-0035).
    coreHelp: {
      group: "start",
      order: 2,
      icon: "✨",
      summary: "Your first requirement in an adopted repo; later ones come through propose.",
    },
    json: { key: "requirement", gate: false, args: "<title>" },
  },
  {
    // ADR-0033: the generator behind the one front door. `forja add usecase`
    // runs `specgate new`, so the contract can change through it.
    name: "add",
    editsContract: true,
    // forja comes through npx and has prompts of its own: not an MCP tool yet.
    mcp: false,
    script: ["add.js"],
    help: {
      group: "core",
      icon: "🧩",
      summary: "In a forja project: a use case, entity or port, with its test and wiring.",
    },
    // Out of the short help since ADR-0035; `status` names it in forja projects.
  },
  {
    name: "req",
    script: ["req.js"],
    subcommands: [
      { name: "add", editsContract: true, mcpArg: "title" },
      { name: "link", editsContract: true, mcpArg: "requirement" },
      { name: "done", editsContract: true, mcpArg: "requirement" },
      { name: "rm", editsContract: true, mcpArg: "requirement" },
      { name: "list" },
    ],
    help: {
      group: "core",
      icon: "📝",
      summary: "Add, link, remove and close requirements without hand-editing the matrix.",
    },
    // Out of the daily help since the matrix is generated (phase 3C): a test
    // that names its requirement is the link, and `new`/`done` cover the rest.
  },
  {
    name: "fix",
    editsContract: true,
    script: ["fix.js"],
    help: {
      group: "core",
      icon: "🔧",
      summary: "Apply the fixes validate suggests (--dry-run to preview).",
    },
  },
  {
    name: "change",
    script: ["change", "cli.js"],
    subcommands: [
      { name: "new", editsContract: true, mcpArg: "id" },
      { name: "list", json: { key: "changes", gate: false } },
      { name: "show", json: { key: "change", gate: false, args: "<id>" } },
      { name: "status", json: { key: "artifacts", gate: false } },
      { name: "validate", json: { key: "change", gate: true, args: "<id>" } },
      { name: "archive", editsContract: true, json: { key: "archive", gate: true, args: "<id>" } },
      { name: "instructions", json: { key: "instructions", gate: false, args: "<artifact>" } },
      { name: "author", editsContract: true, json: { key: "change", gate: true, args: "<id>" } },
      // person-approves REQ-748: a person's act, at a terminal — never a tool an agent's MCP client is offered.
      { name: "approve", editsContract: true, mcp: false },
    ],
    help: {
      group: "core",
      icon: "🔄",
      summary:
        "Propose, approve, review and archive a change (new · list · show · status · approve · validate · archive).",
    },
    // Out of the short help: `propose` and `archive` are its daily verbs
    // (ADR-0035); `--help --all` lists the rest.
  },
  {
    // ADR-0035: the daily verbs. `propose` is `change new`, or `draft` with
    // --from-brief; `apply` is `done`; `archive` is `change archive`.
    name: "propose",
    editsContract: true,
    mcp: false,
    script: ["propose.js"],
    help: {
      group: "core",
      icon: "💡",
      summary:
        "Open a change: an idea, --from-brief, --from-model (a DDD workshop), --from-ticket.",
    },
    coreHelp: {
      group: "daily",
      order: 1,
      icon: "💡",
      summary: "Open a change: an idea, or the next module of docs/brief.md.",
    },
    json: { key: "change", gate: false, args: "<id>" },
  },
  {
    name: "brief",
    subcommands: [
      {
        name: "add",
        script: ["brief_add.js"],
        editsContract: true,
        mcp: false,
        help: {
          group: "core",
          icon: "➕",
          summary: "A new requirement for a module the brief covers, archived or not (REQ-192).",
        },
        json: { key: "brief", gate: false, args: "<module> <text>" },
      },
      {
        // brief-from-workshop REQ-655: a DDD workshop's boards become the brief.
        name: "import",
        script: ["brief_import.js"],
        editsContract: true,
        mcp: false,
        help: {
          group: "core",
          icon: "🧩",
          summary: "A DDD workshop's boards (DDD Toolbox) become the brief's modules (REQ-655).",
        },
        json: { key: "brief", gate: false, args: "<boards folder | board.json…>" },
      },
      {
        // brief-domain-views REQ-658: the domain model, to draw.
        name: "model",
        script: ["brief_model.js"],
        mcp: false,
        help: {
          group: "core",
          icon: "🗺",
          summary:
            "The domain model — contexts, flows, stories — from the workshop or the spec (REQ-658).",
        },
        json: { key: "model", gate: false },
      },
      {
        // brief-domain-views REQ-659: the domain model as DDD Toolbox boards.
        name: "export",
        script: ["brief_export.js"],
        editsContract: false,
        mcp: false,
        help: {
          group: "core",
          icon: "📤",
          summary: "The domain model as boards DDD Toolbox opens (REQ-659).",
        },
        json: { key: "export", gate: false },
      },
    ],
  },
  {
    name: "questions",
    mcp: false,
    script: ["questions.js"],
    help: {
      group: "core",
      icon: "❓",
      summary: "Everything waiting for an answer: open questions and what they block (REQ-187).",
    },
    json: { key: "questions", gate: false },
  },
  {
    name: "answer",
    editsContract: true,
    mcp: false,
    script: ["answer.js"],
    help: {
      group: "core",
      icon: "💬",
      summary: "Answer a question: its row, an assumption to review, the requirements to revise.",
    },
    json: { key: "answer", gate: false, args: "<Q> <answer>" },
  },
  {
    name: "ask",
    editsContract: true,
    mcp: false,
    script: ["ask.js"],
    help: {
      group: "core",
      icon: "🙋",
      summary: "Ask instead of guessing: the requirement waits for the answer (REQ-189).",
    },
    json: { key: "ask", gate: false, args: "<REQ> <question>" },
  },
  {
    // ADR-0037: thinking with the agent before a change exists; writes nothing.
    name: "explore",
    mcp: false,
    script: ["explore.js"],
    help: {
      group: "core",
      icon: "🔭",
      summary:
        "Think with your agent before a change exists: the project's state, nothing written.",
    },
    json: { key: "explore", gate: false, args: "[question]" },
  },
  {
    name: "apply",
    editsContract: true,
    mcp: false,
    script: ["apply.js"],
    help: {
      group: "core",
      icon: "🏁",
      summary: "Deliver one requirement: its test first, then the gate marks it Implemented.",
    },
    coreHelp: {
      group: "daily",
      order: 2,
      icon: "🏁",
      summary: "Deliver the next requirement: test first, the gate, Implemented.",
    },
    json: { key: "requirement", gate: false, args: "[REQ]" },
  },
  {
    name: "archive",
    editsContract: true,
    mcp: false,
    script: ["archive.js"],
    help: {
      group: "core",
      icon: "📦",
      summary: "Merge a change into the specs once every requirement in it is Implemented.",
    },
    coreHelp: {
      group: "daily",
      order: 4,
      icon: "📦",
      summary: "Close a change once all its requirements are delivered.",
    },
    json: { key: "archive", gate: true, args: "<id>" },
  },

  {
    name: "pack",
    subcommands: [
      {
        name: "init",
        script: ["init_pack.js"],
        argsFrom: 1,
        help: {
          group: "pack",
          icon: "📦",
          summary: "Scaffold a new pack skeleton (backend · frontend · contracts).",
        },
      },
      {
        name: "lint",
        script: ["lint_pack.js"],
        argsFrom: 1,
        mcp: "lint_pack",
        help: {
          group: "pack",
          icon: "🔍",
          summary: "Lint a pack: schema, cross-refs, and scenario quality (--strict).",
        },
      },
      {
        name: "infer",
        script: ["infer_pack.js"],
        argsFrom: 1,
        help: {
          group: "pack",
          icon: "🔮",
          summary: "Propose a pack.yaml skeleton from a .feature file.",
        },
      },
      {
        name: "bundle",
        script: ["bundle_pack.js"],
        help: {
          group: "pack",
          icon: "📴",
          summary: "Export a pack repo as a git bundle for air-gapped use.",
        },
      },
    ],
  },

  {
    name: "specops",
    subcommands: [
      {
        name: "add",
        editsContract: true,
        script: ["specops", "add.js"],
        help: {
          group: "specops",
          icon: "➕",
          summary: "Add a pack (npm-install-style); writes .specops.lock.",
        },
      },
      {
        name: "remove",
        editsContract: true,
        script: ["specops", "remove.js"],
        help: {
          group: "specops",
          icon: "➖",
          summary: "Drop a pack entry from .specops.lock.",
        },
      },
      {
        name: "sync",
        editsContract: true,
        script: ["specops", "sync.js"],
        help: {
          group: "specops",
          icon: "🔁",
          summary: "Re-expand packs and three-way merge them, preserving local edits.",
        },
      },
      {
        name: "diff",
        script: ["specops", "diff.js"],
        help: {
          group: "specops",
          icon: "📊",
          summary: "Preview a version bump; --as-change derives a reviewable change.",
        },
        json: { key: "changes", gate: false },
      },
      {
        name: "contribute",
        script: ["specops", "contribute.js"],
        help: {
          group: "specops",
          icon: "📤",
          summary: "Send a local change back upstream to the pack (never pushes).",
        },
      },
    ],
  },

  {
    name: "harness",
    subcommands: [
      {
        name: "run",
        editsContract: true,
        script: ["harness", "run.js"],
        help: {
          group: "harness",
          icon: "🤖",
          summary: "Run the plan → agent → verify → done loop for every pending requirement.",
        },
        json: { key: "results", gate: false, flag: "--format json" },
      },
      {
        name: "prompt",
        script: ["harness", "run.js"],
        help: {
          group: "harness",
          icon: "📝",
          summary: "Print the prompt the harness would hand an agent for one REQ.",
        },
      },
      {
        name: "init",
        editsContract: true,
        script: ["harness", "init.js"],
        help: {
          group: "harness",
          icon: "🧰",
          summary: "Scaffold harness.config.yaml and the prompt prefix.",
        },
      },
      {
        // ADR-0037: an agent's own stream as harness events, at the end of its pipe.
        name: "events",
        mcp: false,
        script: ["harness", "events.js"],
        help: {
          group: "harness",
          icon: "📡",
          summary: "Turn an agent's stream into harness events for the live view (--from claude).",
        },
      },
      {
        name: "report",
        script: ["harness", "report.js"],
        help: {
          group: "harness",
          icon: "📈",
          summary: "What the harness has cost: first-attempt rate, time per delivered requirement.",
        },
        json: { key: "report", gate: false },
      },
      {
        // sandbox-swarm REQ-701: no sandbox left behind unseen.
        name: "sandboxes",
        mcp: false,
        script: ["harness", "sandboxes.js"],
        help: {
          group: "harness",
          icon: "📦",
          summary:
            "Each sandbox the harness made, the hosts it may reach; --prune removes the leftovers.",
        },
        json: { key: "sandboxes", gate: false },
      },
      {
        // agent-routing REQ-690: every agent checked before it is used.
        name: "doctor",
        mcp: false,
        script: ["harness", "doctor.js"],
        help: {
          group: "harness",
          icon: "🩺",
          summary:
            "Which agent each requirement gets, and whether each one is installed and answers.",
        },
        json: { key: "doctor", gate: false },
      },
      {
        // agent-runs-gate REQ-861: the agent checks its own work, read-only.
        name: "gate",
        mcp: false,
        script: ["harness", "gate.js"],
        help: {
          group: "harness",
          icon: "🚦",
          summary: "Run a requirement's harness gate in this worktree, read-only: for the agent.",
        },
        json: { key: "gate", gate: true, args: "<REQ-id>" },
      },
      {
        // REQ-491: what the studio's Stop button and a person at a terminal both use.
        name: "stop",
        mcp: false,
        script: ["harness", "stop.js"],
        help: {
          group: "harness",
          icon: "⏹",
          summary: "Ask the running harness to stop after the requirement in progress.",
        },
        json: { key: "stop", gate: false, args: "--after-current" },
      },
      {
        // REQ-591: answer a run paused between attempts — go on, or --stop.
        name: "continue",
        mcp: false,
        script: ["harness", "continue.js"],
        help: {
          group: "harness",
          icon: "⏯",
          summary: "Answer a run paused between attempts: start the next one, or stop retrying.",
        },
        json: { key: "pause", gate: false },
      },
    ],
  },

  {
    // REQ-542: what a release delivered, from the changes it archived.
    name: "release-notes",
    mcp: false,
    script: ["release_notes.js"],
    help: {
      group: "core",
      icon: "📰",
      summary:
        "Release notes between two refs: the changes archived, by kind, with their requirements.",
    },
    json: { key: "releaseNotes", gate: false, args: "<from>..<to>" },
  },
  {
    // REQ-543: a person checks each scenario, then signs.
    name: "acceptance",
    editsContract: true,
    mcp: false,
    script: ["acceptance.js"],
    help: {
      group: "core",
      icon: "🖋️",
      summary:
        "A change's acceptance checklist; --sign moves its Implemented requirements to Verified.",
    },
    json: { key: "acceptance", gate: false, args: "<change>" },
  },
  {
    // REQ-544: what each actor can do, from what was delivered.
    name: "guide",
    mcp: false,
    script: ["guide.js"],
    help: {
      group: "core",
      icon: "📘",
      summary: "Write docs/guide/<actor>.md: each actor's delivered requirements as steps.",
    },
    json: { key: "guide", gate: false },
  },
  {
    // REQ-548: the layers and their commands, from the evidence on disk.
    name: "stack",
    editsContract: true,
    mcp: false,
    script: ["stack.js"],
    help: {
      group: "core",
      icon: "🧱",
      summary: "Write docs/specs/stack.md: each layer's technology and evidence, and the commands.",
    },
    json: { key: "stack", gate: false },
  },
  {
    // REQ-546: decisions recorded and superseded, never rewritten.
    name: "adr",
    subcommands: [
      {
        name: "new",
        editsContract: true,
        mcp: false,
        script: ["adr.js"],
        argsFrom: 1,
        help: {
          group: "core",
          icon: "🏛️",
          summary: "Record an architecture decision: the next ADR, Proposed, in docs/specs/adr/.",
        },
        json: { key: "adr", gate: false, args: "<title>" },
      },
      {
        name: "supersede",
        editsContract: true,
        mcp: false,
        script: ["adr.js"],
        argsFrom: 1,
        json: { key: "adr", gate: false, args: "<NNNN> <title>" },
      },
      {
        name: "list",
        mcp: false,
        script: ["adr.js"],
        argsFrom: 1,
        json: { key: "adr", gate: false },
      },
    ],
  },
  {
    // REQ-551: a change as one HTML page, for people who do not read the repository.
    name: "review",
    mcp: false,
    script: ["review.js"],
    help: {
      group: "core",
      icon: "📄",
      summary: "A change as one self-contained HTML page to send to whoever decides on it.",
    },
    json: { key: "review", gate: false, args: "<change>" },
  },
  {
    name: "config",
    subcommands: [
      { name: "init", script: ["config_init.js"] },
      // walkthrough-fixes-3 REQ-792: the MCP tools pass only what they declare (REQ-769) — so they declare it.
      { name: "set", script: ["config_set.js"], argsFrom: 1, mcpArg: "key value" },
      { name: "unset", script: ["config_set.js"], argsFrom: 1, mcpArg: "key" },
      { name: "get", script: ["config_set.js"], argsFrom: 1, mcpArg: "key" },
      { name: "list", script: ["config_set.js"], argsFrom: 1 },
      { name: "keys", script: ["config_set.js"], argsFrom: 1 },
    ],
    help: {
      group: "dx",
      icon: "🔩",
      summary: "Project preferences: `config init`, `config set profile full`.",
    },
  },
  {
    name: "agents",
    subcommands: [
      {
        name: "init",
        script: ["agents", "init.js"],
        help: {
          group: "dx",
          icon: "🤖",
          summary: "Wire the loop into Claude, Cursor, Copilot, Aider and more.",
        },
      },
      {
        name: "install",
        script: ["agents", "install.js"],
        // It writes into the user's home, not the project: no agent calls it as a tool.
        mcp: false,
        help: {
          group: "dx",
          icon: "🛡",
          summary: "The agent guards for every project: --global, Claude Code and OpenCode.",
        },
      },
    ],
  },
  {
    // REQ-520 … REQ-526: the studio's agent panel. Its caller is a person's
    // tool, not an agent: no MCP tool asks another agent for a plan.
    name: "agent",
    script: ["agent", "cli.js"],
    mcp: false,
    editsContract: true,
    subcommands: [
      {
        name: "ask",
        help: {
          group: "dx",
          icon: "💬",
          summary: "Your agent proposes a spec change as a plan with its diff; nothing is written.",
        },
        json: { key: "plan", gate: false, args: '"<request>"' },
      },
      {
        name: "apply",
        json: { key: "applied", gate: false, args: "<plan-id>" },
      },
      {
        name: "discard",
        json: { key: "discarded", gate: false, args: "<plan-id>" },
      },
      {
        name: "plans",
        json: { key: "plans", gate: false },
      },
    ],
  },
  {
    name: "update",
    editsContract: true,
    script: ["update.js"],
    help: {
      group: "dx",
      icon: "🔄",
      summary: "Refresh generated agent files after a CLI upgrade, keeping your edits.",
    },
  },
  {
    name: "schema",
    script: ["schema", "cli.js"],
    subcommands: [{ name: "which" }, { name: "init" }, { name: "fork" }, { name: "validate" }],
    help: {
      group: "dx",
      icon: "📐",
      summary: "Inspect or fork the artefact graph a change follows.",
    },
  },
  {
    name: "completion",
    script: ["completion.js"],
    subcommands: [{ name: "bash" }, { name: "zsh" }, { name: "fish" }],
    help: {
      group: "dx",
      icon: "💻",
      summary: "Print a shell completion script (bash · zsh · fish).",
    },
  },
  {
    name: "studio",
    script: ["studio.js"],
    help: {
      group: "dx",
      icon: "🎨",
      summary: "Serve a local, read-only HTML view of the spec tree (--json for agents).",
    },
  },
  {
    name: "mcp",
    script: ["cli", "commands", "mcp", "index.js"],
    subcommands: [
      {
        name: "serve",
        mcp: false,
        help: {
          group: "core",
          icon: "🔌",
          summary: "Run the MCP server over stdio — what the generated MCP configs start.",
        },
      },
      {
        name: "install",
        mcp: false,
        help: {
          group: "core",
          icon: "🔌",
          summary: "Install MCP server configuration for AI clients.",
        },
      },
    ],
  },
];

// ── Derived views ─────────────────────────────────────────────────────────────

/** One row of the published agent-contract table. */
export interface JsonContractRow {
  command: string;
  nullShapeKey: string;
  gate: boolean;
}

/** One line of `--help`, under its group. */
export interface HelpListing {
  label: string;
  icon: string;
  summary: string;
  order?: number;
}

/** A help group with the lines it lists. */
export interface HelpSection {
  group: string;
  title: string;
  rows: HelpListing[];
}

/** Every top-level command name, in declaration order. */
export function commandNames(): string[] {
  return SURFACE.map((c) => c.name);
}

/** `{ command: [sub, …] }` for every command that dispatches further. */
export function subcommandNames(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const command of SURFACE) {
    if (command.subcommands) out[command.name] = command.subcommands.map((s) => s.name);
  }
  return out;
}

/**
 * Every row that speaks the JSON contract, flattened to the exact invocation
 * an agent types. `gen_agent_contract.ts` renders these straight into the
 * published table, so the string is the contract's own spelling.
 */
export function jsonContractRows(): JsonContractRow[] {
  const rows: JsonContractRow[] = [];
  const push = (invocation: string, json: JsonContract) => {
    const args = json.args ? ` ${json.args}` : "";
    const flag = json.flag || "--json";
    rows.push({
      command: `${invocation}${args} ${flag}`,
      nullShapeKey: json.key,
      gate: Boolean(json.gate),
    });
  };
  for (const command of SURFACE) {
    if (command.json) push(command.name, command.json);
    for (const sub of command.subcommands || []) {
      if (sub.json) push(`${command.name} ${sub.name}`, sub.json);
    }
  }
  return rows;
}

/**
 * Rows that print their own line in `--help --all`, grouped and ordered as
 * the help does. A row's label is `command` or `command sub`, which is why
 * the help can list `ci init` and `plan` side by side.
 */
export function helpRows(): HelpSection[] {
  const byGroup = new Map(HELP_GROUPS.map((g) => [g.id, [] as HelpListing[]]));
  const add = (label: string, help: HelpRow) => {
    const bucket = byGroup.get(help.group);
    if (!bucket) throw new Error(`surface: unknown help group '${help.group}' on '${label}'`);
    bucket.push({ label, icon: help.icon, summary: help.summary });
  };
  for (const command of SURFACE) {
    if (command.help) add(command.name, command.help);
    for (const sub of command.subcommands || []) {
      if (sub.help) add(`${command.name} ${sub.name}`, sub.help);
    }
  }
  // Every group has its bucket: the map was built from this same list.
  return HELP_GROUPS.map((g) => ({ group: g.id, title: g.title, rows: byGroup.get(g.id)! }));
}

/** The same, for the narrowed daily surface. */
export function coreHelpRows(): HelpSection[] {
  const byGroup = new Map(CORE_GROUPS.map((g) => [g.id, [] as HelpListing[]]));
  for (const command of SURFACE) {
    if (!command.coreHelp) continue;
    const bucket = byGroup.get(command.coreHelp.group);
    if (!bucket) {
      throw new Error(`surface: unknown core help group on '${command.name}'`);
    }
    bucket.push({
      label: command.name,
      icon: command.coreHelp.icon,
      summary: command.coreHelp.summary,
      order: command.coreHelp.order,
    });
  }
  for (const rows of byGroup.values()) {
    rows.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }
  return CORE_GROUPS.map((g) => ({ group: g.id, title: g.title, rows: byGroup.get(g.id)! }));
}

/**
 * How many commands the full help lists but the narrowed one does not — the
 * number `usage()` quotes when it points at `--help --all`. It was prose, and
 * prose does not recount itself when a command is added.
 */
export function hiddenCommandCount(): number {
  return SURFACE.filter((c) => !c.coreHelp).length;
}

/**
 * `{ toolName: "command" | "command sub" }` for every row an MCP tool fronts.
 */
export function mcpTools(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const command of SURFACE) {
    if (command.subcommands) {
      for (const sub of command.subcommands) {
        if (command.mcp === false || sub.mcp === false) continue;
        const toolName =
          (typeof sub.mcp === "string" ? sub.mcp : false) ||
          `specgate_${command.name}_${sub.name}`.replace(/-/g, "_");
        out[toolName] = `${command.name} ${sub.name}`;
      }
    } else {
      if (command.mcp === false) continue;
      const toolName =
        (typeof command.mcp === "string" ? command.mcp : false) ||
        `specgate_${command.name}`.replace(/-/g, "_");
      out[toolName] = command.name;
    }
  }
  return out;
}

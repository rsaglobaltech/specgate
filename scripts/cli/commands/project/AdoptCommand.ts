import { sourceFiles } from "../../../lib/source-files";
import { UNDECIDED, mergeContract } from "../../../agents/contract-file";
import { installDetectedAgents } from "../../../agents/detect";
import { adoptionAreas, readinessText, settle } from "./readiness";
import * as fs from "node:fs";
import { migrateToDerived, needsUnionMerge } from "../spec/MatrixCommand";
import * as path from "node:path";
import { renderTemplate } from "../../../../packages/core/src/domain/PackSpec";
import { slugify } from "./WizardCommand";
import { installGate, refreshGate, setUpBdd } from "./gate";
import { BaseCommand } from "../../../lib/command";
import type { Capability } from "./OnboardCommand";

import { findCliRoot } from "../../../lib/project-root";

import { detectTestCommand } from "../../../../packages/core/src/domain/TestCommand";
import { startupTestAdvice, withBuild } from "../../../harness/init";
import { readHarnessConfig } from "../../../../packages/core/src/infrastructure/HarnessConfigFile";
import * as ui from "../../../lib/ui";

/**
 * `adopt` and `harness init` used to answer this differently on the same
 * `pom.xml`. One detector now, so a project gets one answer.
 */
function sharedTestCommand(dir: string): string {
  return (
    detectTestCommand({
      exists: (rel) => fs.existsSync(path.join(dir, rel)),
      read: (rel) => {
        try {
          return fs.readFileSync(path.join(dir, rel), "utf8");
        } catch {
          return null;
        }
      },
    }) || ""
  );
}

const ROOT_DIR = findCliRoot(__dirname);
const ADOPT_TEMPLATES = path.join(ROOT_DIR, "templates", "adopt");
const ADOPT_AGENTS_TEMPLATE = path.join(ROOT_DIR, "templates", "base", "AGENTS.md.tpl");

function logInfo(msg: string) {
  process.stdout.write(ui.logLine(msg));
}
function logWarn(msg: string) {
  process.stdout.write(ui.warn(msg));
}
function logError(msg: string) {
  process.stderr.write(ui.fail(msg));
}
function fail(msg: string, exitCode = 1): never {
  logError(msg);
  process.exit(exitCode);
}

function usage() {
  process.stdout.write(
    "Usage:\n" +
      "  specgate adopt [--project-dir <dir>] [--dry-run] [--monorepo] [--scope <path>]\n" +
      "                 [--no-capabilities] [--var KEY=VALUE]...\n\n" +
      "Installs Spec-Driven Development on an existing repository:\n" +
      "- detects the stack from pom.xml / build.gradle / package.json / go.mod\n" +
      "- generates spec.md, AI_RULES.md, features/adoption/baseline.feature,\n" +
      "  docs/specs/traceability.md and docs/specs/adr/README.md\n" +
      "- seeds one proposed requirement per capability the layout implies\n" +
      "- never overwrites existing files and never modifies source code\n\n" +
      "Options:\n" +
      "  --project-dir <dir>  Repository to adopt (default: current directory)\n" +
      "  --dry-run            Print what would be written without writing\n" +
      "  --monorepo           Adopt every module the repository declares and write\n" +
      "                       the specops.config.yaml that `validate` reads\n" +
      "  --scope <path>       Specify only the area you are touching: proposals and the\n" +
      "                       baseline scenario limited to that path\n" +
      "  --no-capabilities    Do not seed proposed requirements — skeleton only\n  --keep-matrix        Keep traceability.md hand-maintained instead of generated\n  --no-agents          Do not install the /specgate:* commands for the agents found here\n" +
      "  --no-ci              Write no CI file (default: the spec gate, `specgate ci init`)\n" +
      "  --var KEY=VALUE      Override a detected value (PROJECT_NAME, PROJECT_SLUG,\n" +
      "                       DOMAIN, STACK, API_STYLE, TESTING, TEST_CMD)\n"
  );
}

export function parseArgs(argv: string[]) {
  const opts = {
    projectDir: process.cwd(),
    dryRun: false,
    monorepo: false,
    noCapabilities: false,
    keepMatrix: false,
    noAgents: false,
    scope: "",
    yes: false,
    /** `--no-ci`: write no CI file (REQ-455). */
    noCi: false,
    vars: {} as Record<string, string>,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--project-dir" && argv[i + 1]) {
      opts.projectDir = path.resolve(argv[++i]);
    } else if (a === "--dry-run") {
      opts.dryRun = true;
    } else if (a === "--monorepo") {
      opts.monorepo = true;
    } else if (a === "--no-capabilities") {
      opts.noCapabilities = true;
    } else if (a === "--keep-matrix") {
      opts.keepMatrix = true;
    } else if (a === "--no-agents") {
      opts.noAgents = true;
    } else if (a === "--scope" && argv[i + 1]) {
      opts.scope = argv[++i].replace(/\\/g, "/").replace(/\/+$/, "");
    } else if (a === "--yes" || a === "-y") {
      opts.yes = true;
    } else if (a === "--no-ci") {
      opts.noCi = true;
    } else if (a === "--var" && argv[i + 1]) {
      const pair = argv[++i];
      const eq = pair.indexOf("=");
      if (eq === -1) fail(`--var expects KEY=VALUE, got: ${pair}`, 2);
      opts.vars[pair.slice(0, eq)] = pair.slice(eq + 1);
    } else if (a === "--help" || a === "-h") {
      usage();
      process.exit(0);
    } else {
      logError(`Unknown argument: ${a}`);
      usage();
      process.exit(2);
    }
  }
  return opts;
}

function readIfExists(p: string): string | null {
  try {
    return fs.readFileSync(p, "utf8");
  } catch {
    return null;
  }
}

// The project's own coordinates sit at the top level of the POM, but the
// first `<artifactId>` in the file is usually the `<parent>`'s — a Spring Boot
// project was reported as `spring-boot-starter-parent` (#69). Blocks that carry
// other `<artifactId>`s or `<name>`s are removed before matching.
const POM_NESTED_BLOCKS = [
  "parent",
  "dependencies",
  "dependencyManagement",
  "build",
  "profiles",
  "reporting",
  "organization",
  "licenses",
  "developers",
  "contributors",
  "scm",
  "distributionManagement",
  "repositories",
  "pluginRepositories",
  "issueManagement",
  "ciManagement",
  "mailingLists",
  "modules",
  "properties",
];

function stripBlocks(text: string, open: string, close: string): string {
  let out = "";
  let from = 0;
  for (;;) {
    const start = text.indexOf(open, from);
    if (start === -1) return out + text.slice(from);
    const end = text.indexOf(close, start + open.length);
    if (end === -1) return out + text.slice(from);
    out += text.slice(from, start);
    from = end + close.length;
  }
}

export function pomProjectName(pom: string): string | null {
  let top = stripBlocks(pom, "<!--", "-->");
  for (const tag of POM_NESTED_BLOCKS) top = stripBlocks(top, `<${tag}>`, `</${tag}>`);
  const name = /<name>([^<]+)<\/name>/.exec(top)?.[1]?.trim();
  if (name && !name.includes("${")) return name;
  const artifactId = /<artifactId>([^<]+)<\/artifactId>/.exec(top)?.[1]?.trim();
  return artifactId && !artifactId.includes("${") ? artifactId : null;
}

// `rootProject.name = "x"` in settings.gradle or settings.gradle.kts (#69).
export function gradleRootProjectName(dir: string): string | null {
  for (const f of ["settings.gradle.kts", "settings.gradle"]) {
    const text = readIfExists(path.join(dir, f));
    const m = text && /rootProject\.name\s*=\s*["']([^"'\n]+)["']/.exec(text);
    if (m) return m[1].trim();
  }
  return null;
}

/**
 * The stack, monorepo included. A root `package.json` with workspaces is the
 * build's front door, not the whole stack: a forja project keeps its Spring
 * API in `apps/api` and its Next.js app in `apps/web`, and reading only the
 * root wrote "Stack: Node.js" into the contract an agent works from (REQ-153).
 */
export function detectStack(dir: string) {
  const facts = detectManifest(dir);
  if (facts.detected !== "package.json" || !hasWorkspaces(dir)) return facts;
  const stacks: string[] = [];
  const testing: string[] = [];
  for (const app of appDirs(dir)) {
    const sub = detectManifest(path.join(dir, app));
    if (sub.detected === "none") continue;
    stacks.push(`${sub.STACK} (${app})`);
    for (const t of sub.TESTING.split(/,\s*/)) if (!testing.includes(t)) testing.push(t);
  }
  if (stacks.length === 0) return facts;
  return {
    ...facts,
    STACK: stacks.join(" + "),
    TESTING: testing.join(", "),
    detected: "workspaces",
  };
}

function hasWorkspaces(dir: string): boolean {
  try {
    const pkg = JSON.parse(readIfExists(path.join(dir, "package.json")) ?? "{}") as {
      workspaces?: unknown;
    };
    return (
      Array.isArray(pkg.workspaces) ||
      (typeof pkg.workspaces === "object" && pkg.workspaces !== null)
    );
  } catch {
    return false;
  }
}

/** `apps/*`, `services/*` and `backend`: where a monorepo keeps what it runs. */
function appDirs(dir: string): string[] {
  const out: string[] = [];
  for (const parent of ["apps", "services"]) {
    const full = path.join(dir, parent);
    if (!fs.existsSync(full)) continue;
    for (const e of fs
      .readdirSync(full, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isDirectory()) out.push(`${parent}/${e.name}`);
    }
  }
  if (fs.existsSync(path.join(dir, "backend"))) out.push("backend");
  return out;
}

function detectManifest(dir: string) {
  const facts = {
    PROJECT_NAME: path.basename(dir),
    STACK: UNDECIDED,
    TESTING: UNDECIDED,
    TEST_CMD: "echo 'configure your test command'",
    detected: "none",
  };

  const pom = readIfExists(path.join(dir, "pom.xml"));
  if (pom !== null) {
    const parts = ["Java"];
    const javaVersion =
      pom.match(/<java\.version>([^<]+)<\/java\.version>/) ||
      pom.match(/<maven\.compiler\.release>([^<]+)<\/maven\.compiler\.release>/);
    if (javaVersion) parts[0] = `Java ${javaVersion[1].trim()}`;
    if (pom.includes("spring-boot")) parts.push("Spring Boot");
    if (pom.includes("quarkus")) parts.push("Quarkus");
    if (pom.includes("hapi-fhir")) parts.push("HAPI FHIR");
    parts.push("Maven");
    const projectName = pomProjectName(pom);
    if (projectName) facts.PROJECT_NAME = projectName;
    facts.STACK = parts.join(", ");
    facts.TESTING = pom.includes("testcontainers") ? "JUnit 5, Testcontainers" : "JUnit 5";
    facts.TEST_CMD = sharedTestCommand(dir);
    facts.detected = "pom.xml";
    return facts;
  }

  const gradleFile = ["build.gradle", "build.gradle.kts"].find(
    (f) => readIfExists(path.join(dir, f)) !== null
  );
  const gradle = gradleFile ? readIfExists(path.join(dir, gradleFile)) : null;
  if (gradleFile && gradle !== null) {
    const parts = [gradle.includes("kotlin") ? "Kotlin" : "Java"];
    if (gradle.includes("spring-boot") || gradle.includes("org.springframework.boot")) {
      parts.push("Spring Boot");
    }
    parts.push("Gradle");
    facts.STACK = parts.join(", ");
    facts.TESTING = "JUnit 5";
    const rootName = gradleRootProjectName(dir);
    if (rootName) facts.PROJECT_NAME = rootName;
    facts.TEST_CMD = sharedTestCommand(dir);
    facts.detected = gradleFile;
    return facts;
  }

  const pkgRaw = readIfExists(path.join(dir, "package.json"));
  if (pkgRaw !== null) {
    // Only the fields read below; anything else in package.json is ignored.
    let pkg:
      | {
          name?: unknown;
          scripts?: Record<string, string>;
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        }
      | undefined;
    try {
      pkg = JSON.parse(pkgRaw);
    } catch {
      logWarn("package.json is not valid JSON — falling back to generic Node.js facts.");
    }
    if (!pkg || typeof pkg !== "object") pkg = {};
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    const parts = ["Node.js"];
    if (deps.typescript) parts.push("TypeScript");
    for (const fw of ["react", "vue", "@angular/core", "express", "fastify", "next"]) {
      if (deps[fw]) parts.push(fw.replace("@angular/core", "Angular"));
    }
    if (pkg.name) facts.PROJECT_NAME = String(pkg.name).replace(/^@[^/]+\//, "");
    facts.STACK = parts.join(", ");
    facts.TESTING = deps.vitest ? "Vitest" : deps.jest ? "Jest" : "npm test";
    facts.TEST_CMD = pkg.scripts && pkg.scripts.test ? "npm test" : facts.TEST_CMD;
    facts.detected = "package.json";
    return facts;
  }

  if (readIfExists(path.join(dir, "go.mod")) !== null) {
    facts.STACK = "Go";
    facts.TESTING = "go test";
    facts.TEST_CMD = "go test ./...";
    facts.detected = "go.mod";
    return facts;
  }

  // Python. A cold adoption on Flask reported `detected from none` with
  // `pyproject.toml` sitting in the root, so `Stack: unknown` propagated into
  // spec.md, AI_RULES.md and every capability proposal downstream. Meanwhile
  // `harness init`, in the same directory, wrote `test_cmd: pytest` — the two
  // halves of the tool disagreeing about what the project even is.
  const pyproject = readIfExists(path.join(dir, "pyproject.toml"));
  const setupPy = readIfExists(path.join(dir, "setup.py"));
  const requirements = readIfExists(path.join(dir, "requirements.txt"));
  if (pyproject !== null || setupPy !== null || requirements !== null) {
    const source = pyproject || setupPy || requirements || "";
    const parts = ["Python"];
    if (/\bdjango\b/i.test(source)) parts.push("Django");
    else if (/\bfastapi\b/i.test(source)) parts.push("FastAPI");
    else if (/\bflask\b/i.test(source)) parts.push("Flask");
    if (/\bpoetry\b/i.test(source)) parts.push("Poetry");
    else if (pyproject !== null) parts.push("pyproject");
    facts.STACK = parts.join(", ");
    // `tox.ini` means the project runs its suite through tox; saying `pytest`
    // there would be a guess that fails on the first run.
    const viaTox = readIfExists(path.join(dir, "tox.ini")) !== null;
    facts.TESTING = viaTox ? "tox" : "pytest";
    facts.TEST_CMD = viaTox ? "tox" : "pytest";
    facts.detected =
      pyproject !== null ? "pyproject.toml" : setupPy !== null ? "setup.py" : "requirements.txt";
    const nameMatch = /^\s*name\s*=\s*["']([^"']+)["']/m.exec(source);
    if (nameMatch) facts.PROJECT_NAME = nameMatch[1].trim();
    return facts;
  }

  if (readIfExists(path.join(dir, "Cargo.toml")) !== null) {
    facts.STACK = "Rust, Cargo";
    facts.TESTING = "cargo test";
    facts.TEST_CMD = "cargo test";
    facts.detected = "Cargo.toml";
    return facts;
  }

  const composer = readIfExists(path.join(dir, "composer.json"));
  if (composer !== null) {
    facts.STACK = "PHP, Composer";
    if (/"phpunit\/phpunit"/.test(composer)) {
      facts.TESTING = "PHPUnit";
      facts.TEST_CMD = "vendor/bin/phpunit";
    }
    facts.detected = "composer.json";
    return facts;
  }

  const gemfile = readIfExists(path.join(dir, "Gemfile"));
  if (gemfile !== null) {
    facts.STACK = /^\s*gem\s+["']rails["']/m.test(gemfile) ? "Ruby, Rails" : "Ruby, Bundler";
    if (/^\s*gem\s+["']rspec/m.test(gemfile)) {
      facts.TESTING = "RSpec";
      facts.TEST_CMD = "bundle exec rspec";
    }
    facts.detected = "Gemfile";
    return facts;
  }

  // .NET puts the manifest next to the code rather than at the root, so this
  // looks for one rather than reading a fixed name.
  const csproj = fs.existsSync(dir)
    ? fs.readdirSync(dir).find((f) => f.endsWith(".csproj") || f.endsWith(".sln"))
    : undefined;
  if (csproj) {
    facts.STACK = ".NET";
    facts.TESTING = "dotnet test";
    facts.TEST_CMD = "dotnet test";
    facts.detected = csproj;
    return facts;
  }

  return facts;
}

/**
 * What adoption says of the project in `spec.md`, the matrix and the baseline
 * scenario (issue #513): code to preserve, or none yet. A folder with no code
 * has no behaviour to preserve, so its first requirement is one its first test
 * meets.
 */
const BASELINE = {
  existing: {
    PROJECT_TYPE: "existing",
    API_STYLE: "as built",
    ADOPTED_AS: "Adopted into Spec-Driven Development on an existing codebase (brownfield).",
    ADOPTED_NEXT:
      "Existing behaviour is retro-filled requirement by requirement — start with\n> the ones your team is actively changing.",
    BASELINE_TITLE: "Existing behaviour is preserved",
    BASELINE_BODY:
      "The adopted codebase keeps working: the full test suite passes on every\n" +
      "change. This requirement anchors the traceability matrix until real\n" +
      "requirements are retro-filled from the existing code and tests.",
    BASELINE_USE_CASE: "Preserve existing behaviour",
    feature: "baseline.feature.tpl",
  },
  fresh: {
    PROJECT_TYPE: "new",
    API_STYLE: UNDECIDED,
    ADOPTED_AS: "Set up for Spec-Driven Development before any code was written.",
    ADOPTED_NEXT: "Start with the first thing the product should do.",
    BASELINE_TITLE: "The project builds and its tests run",
    BASELINE_BODY:
      "A clean checkout builds, and its test suite runs and passes with at least one\n" +
      "test. This is the first requirement of a project with no code yet: the first\n" +
      "test meets it, and it anchors the traceability matrix until the first\n" +
      "behaviour is specified.",
    BASELINE_USE_CASE: "Build and test the project",
    feature: "first.feature.tpl",
  },
} as const;

const ADOPT_FILES = [
  ["spec.md.tpl", "spec.md"],
  ["baseline.feature.tpl", "features/adoption/baseline.feature"],
  ["traceability.md.tpl", "docs/specs/traceability.md"],
  ["adr-readme.md.tpl", "docs/specs/adr/README.md"],
  // REQ-538: one word for one thing, empty until the team fills it.
  ["glossary.md.tpl", "docs/specs/glossary.md"],
];

/**
 * Turn the capabilities `onboard` reads off the layout into seeded requirements.
 *
 * Without this the two commands do not speak: `onboard` proposes eight
 * capabilities with evidence and file counts, and then `adopt` throws them away
 * and writes a single placeholder. That seam is where adoption dies — measured
 * on `lixi-platform`, adopted months ago and still sitting on `REQ-001` while
 * the repository carries 297 tests.
 *
 * Every seeded requirement is labelled a proposal and starts `Draft` with a
 * `TBD` test, so nothing here claims to be specified or verified. It exists to
 * replace the blank page with eight arguable statements.
 */
export function buildProposedRequirements(capabilities: Capability[]) {
  if (capabilities.length === 0) return { spec: "", rows: "" };

  const spec = capabilities
    .map((cap, i) => {
      const id = `REQ-${String(i + 2).padStart(3, "0")}`;
      return (
        `\n## ${id} — ${cap.title}\n\n` +
        `**Proposed, not specified.** Read off \`${cap.evidence}\` ` +
        `(${cap.files} source file${cap.files === 1 ? "" : "s"}), which says this codebase has a\n` +
        `${cap.title} area — not what it must do. Replace this paragraph with one behaviour you\n` +
        `already rely on, add its scenario under \`features/${cap.id}/\`, then\n` +
        `\`specgate req link ${id} --code <path> --test <path>\`.\n`
      );
    })
    .join("");

  const rows = capabilities
    .map((cap, i) => {
      const id = `REQ-${String(i + 2).padStart(3, "0")}`;
      return `| ${id} | - | - | UC-${String(i + 2).padStart(3, "0")} ${cap.title} | - | - | - | \`${cap.evidence}\` | TBD | Draft |`;
    })
    .join("\n");

  return { spec, rows: `${rows}\n` };
}

interface AdoptOptions {
  projectDir: string;
  dryRun: boolean;
  monorepo: boolean;
  noCapabilities: boolean;
  noAgents?: boolean;
  /** REQ-337: the one area being specified, relative to the repository. */
  scope?: string;
  /** Save what adoption detects without asking (REQ-470); no terminal means the same. */
  yes?: boolean;
  vars: Record<string, string>;
}

/**
 * What `--scope` changes in a generated file (REQ-337): spec.md says which area
 * it specifies, and the baseline scenario pins that area's behaviour.
 */
function scoped(dst: string, text: string, scope: string): string {
  if (!scope) return text;
  if (dst === "spec.md") {
    return text.replace(
      /^(# .*\n)/,
      `$1\n> Scope: \`${scope}\` — only this area is specified so far (\`specgate adopt --scope ${scope}\`). ` +
        `The rest of the repository is adopted as it is, and specified when it is touched.\n`
    );
  }
  if (dst === "features/adoption/baseline.feature") {
    return text
      .replace(
        "Feature: Existing behaviour is preserved",
        `Feature: Existing behaviour of ${scope} is preserved`
      )
      .replace("Then every existing test passes", `Then every existing test of ${scope} passes`);
  }
  return text;
}

/** Adopt one directory. */
function adoptOne(dir: string, opts: AdoptOptions, { quiet = false } = {}) {
  const say = quiet ? () => {} : logInfo;

  const detected = detectStack(dir);

  // Required lazily: OnboardCommand imports detectStack from this file, and a
  // top-level import would close the cycle.
  const onboard = require("./OnboardCommand") as typeof import("./OnboardCommand");
  const found: Capability[] = opts.noCapabilities
    ? []
    : opts.scope
      ? onboard.capabilitiesUnder(dir, path.join(dir, opts.scope))
      : onboard.proposeAllCapabilities(dir);
  const capabilities = found.slice(0, onboard.MAX_PROPOSED);
  // Issue #513: no manifest and no source file is a project with no code yet.
  const fresh = detected.detected === "none" && sourceFiles(dir).length === 0;
  const { feature: baselineFeature, ...baseline } = fresh ? BASELINE.fresh : BASELINE.existing;
  // REQ-338: more areas than a person can review is said, with the way out.
  if (found.length > capabilities.length && !quiet) {
    const left = found.slice(capabilities.length).map((c) => c.id);
    logWarn(
      `[adopt_too_big] ${found.length} areas found, ${capabilities.length} proposed: ${left.length} left out (${left.join(", ")}). ` +
        `A specification this size is not reviewed: specify the part you are touching with specgate adopt --scope <area>.`
    );
  }
  // The areas read off the code are not requirements (REQ-471): they go to
  // docs/specs/adoption.md, and spec.md and the matrix start with REQ-001 alone.

  // A string map, not a literal: `opts.vars` (`--var KEY=VALUE`) may override any key.
  const vars: Record<string, string> = {
    PROJECT_NAME: detected.PROJECT_NAME,
    PROJECT_SLUG: slugify(detected.PROJECT_NAME),
    DOMAIN: "general",
    STACK: detected.STACK,
    ...baseline,
    TESTING: detected.TESTING,
    TEST_CMD: detected.TEST_CMD,
    PROPOSED_REQUIREMENTS: "",
    PROPOSED_ROWS: "",
    ...opts.vars,
  };

  // The gate builds too, when the project has a build script (#62): the job
  // in CI did, and the command saved here did not, so the two ran different
  // things. A command given with --var is taken as written.
  if (!opts.vars.TEST_CMD) vars.TEST_CMD = withBuild(dir, vars.TEST_CMD) ?? vars.TEST_CMD;

  say(
    `🔍 Stack detection: ${detected.detected === "none" ? "no build manifest found" : detected.detected}`
  );
  say(`- Project: ${vars.PROJECT_NAME}`);
  say(`- Stack: ${vars.STACK}`);
  say(`- Test command: ${vars.TEST_CMD}`);
  if (fresh && !quiet) logInfo("- No code here yet: set up as a new project.");
  if (detected.detected === "none" && !quiet) {
    logWarn(
      'No build manifest here, so the stack is not decided: specgate config set stack "<your stack>" ' +
        "— or, for a new application, specgate init --forja generates one."
    );
  }

  let written = 0;
  let skipped = 0;
  for (const [tpl, dst] of ADOPT_FILES) {
    const dstPath = path.join(dir, dst);
    if (fs.existsSync(dstPath)) {
      if (!quiet) logWarn(`skip (exists): ${dst}`);
      skipped++;
      continue;
    }
    const rendered = scoped(
      dst,
      renderTemplate(
        fs.readFileSync(
          path.join(ADOPT_TEMPLATES, tpl === "baseline.feature.tpl" ? baselineFeature : tpl),
          "utf8"
        ),
        vars
      ),
      opts.scope || ""
    );
    if (opts.dryRun) {
      say(`[dry-run] write ${dst}`);
    } else {
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.writeFileSync(dstPath, rendered, "utf8");
      say(`write ${dst}`);
    }
    written++;
  }

  // AGENTS.md: the agent contract (ADR-0031). A repository often has one
  // already; the contract goes in a marked block and the team's text stays.
  {
    const agentsPath = path.join(dir, "AGENTS.md");
    const existing = fs.existsSync(agentsPath) ? fs.readFileSync(agentsPath, "utf8") : null;
    const contract = renderTemplate(fs.readFileSync(ADOPT_AGENTS_TEMPLATE, "utf8"), {
      ARCHITECTURE: "minimal",
      DOMAIN: "see spec.md",
      ...vars,
      STACK_RULES: [
        `- The test command is \`${vars.TEST_CMD}\`.`,
        fs.readFileSync(path.join(ADOPT_TEMPLATES, "stack-rules.md"), "utf8").trimEnd(),
      ].join("\n"),
      ARCHITECTURE_MODELING_RULES:
        "- Keep business logic out of framework code: no business rules in controllers, components, or infrastructure adapters.",
      ARCHITECTURE_CHECKS: "",
    });
    if (opts.dryRun) {
      say(`[dry-run] ${existing === null ? "write" : "add the specgate block to"} AGENTS.md`);
    } else {
      fs.writeFileSync(agentsPath, mergeContract(existing, contract), "utf8");
      say(
        existing === null
          ? "write AGENTS.md"
          : "add the specgate block to AGENTS.md (your text kept)"
      );
    }
    written++;
  }

  if (capabilities.length > 0) {
    const areasPath = path.join(dir, "docs", "specs", "adoption.md");
    if (fs.existsSync(areasPath)) {
      if (!quiet) logWarn("skip (exists): docs/specs/adoption.md");
      skipped++;
    } else if (opts.dryRun) {
      say(
        `[dry-run] write docs/specs/adoption.md (${capabilities.length} areas found in the code)`
      );
      written++;
    } else {
      fs.mkdirSync(path.dirname(areasPath), { recursive: true });
      fs.writeFileSync(areasPath, adoptionAreas(dir, vars.PROJECT_NAME, capabilities), "utf8");
      say(`write docs/specs/adoption.md (${capabilities.length} areas found in the code)`);
      written++;
    }
  }

  if (!fs.existsSync(path.join(dir, "README.md"))) {
    if (opts.dryRun) {
      say("[dry-run] write README.md (was missing)");
    } else {
      fs.writeFileSync(
        path.join(dir, "README.md"),
        `# ${vars.PROJECT_NAME}\n\nBuild and test: \`${vars.TEST_CMD}\`\n`,
        "utf8"
      );
      say("write README.md (was missing)");
    }
    written++;
  }

  const testCmd = detected.detected === "none" ? null : vars.TEST_CMD;
  return { written, skipped, capabilities, testCmd, fresh };
}

/**
 * `--monorepo`: adopt every module the repository declares, and write the
 * `specops.config.yaml` that puts `validate` into monorepo mode.
 *
 * The mode already existed (B8) but nothing generated its config, so the
 * documented path was "hand-write a projects list and run adopt once per
 * module". The module list is the same one `onboard` reads — a directory with
 * its own build manifest — so this is bookkeeping, not new inference.
 */
function adoptMonorepo(dir: string, opts: AdoptOptions): never {
  const { findDeclaredModules } = require("./OnboardCommand") as typeof import("./OnboardCommand");
  const modules = findDeclaredModules(dir);

  if (modules.length < 2) {
    fail(
      `--monorepo found ${modules.length} declared module(s) under ${dir}.\n` +
        "A module is a directory with its own build manifest (pom.xml, build.gradle,\n" +
        "package.json, Cargo.toml, go.mod, *.gemspec, *.csproj…).\n" +
        "Adopt this repository as a single project instead: specgate adopt",
      2
    );
  }

  logInfo(`🗂️ Monorepo: ${modules.length} declared module(s)`);
  let written = 0;
  let skipped = 0;
  const adopted: string[] = [];

  for (const mod of modules) {
    const rel = path.relative(dir, mod.dir).split(path.sep).join("/");
    if (fs.existsSync(path.join(mod.dir, "spec.md"))) {
      logWarn(`skip (already adopted): ${rel}`);
      adopted.push(rel);
      skipped++;
      continue;
    }
    logInfo(`── ${rel}`);
    const r = adoptOne(mod.dir, opts, { quiet: true });
    logInfo(
      `   ${opts.dryRun ? "[dry-run] " : ""}${r.written} file(s), ${r.capabilities.length} capability requirement(s) seeded`
    );
    written += r.written;
    adopted.push(rel);
  }

  const cfgPath = path.join(dir, "specops.config.yaml");
  if (fs.existsSync(cfgPath)) {
    logWarn("skip (exists): specops.config.yaml — check its projects: list covers every module");
    skipped++;
  } else {
    const body =
      "# Monorepo layout for `specgate validate .` — one entry per adopted module.\n" +
      "# Generated by `specgate adopt --monorepo`; edit freely.\n" +
      "projects:\n" +
      adopted.map((rel) => `  - path: ${rel}\n`).join("");
    if (opts.dryRun) {
      logInfo("[dry-run] write specops.config.yaml");
    } else {
      fs.writeFileSync(cfgPath, body, "utf8");
      logInfo("write specops.config.yaml");
    }
    written++;
  }

  logInfo("📋 Summary");
  installGate(dir, opts);
  logInfo(`- Files written: ${written}${opts.dryRun ? " (dry-run, nothing on disk)" : ""}`);
  logInfo(`- Skipped: ${skipped}`);
  logWarn("This does not certify your code yet — it certifies the skeleton.");
  logInfo("  A green `validate` right now means the structure is in place, not that any");
  logInfo("  behaviour is covered. It starts meaning something when the requirements below");
  logInfo("  are real and their scenarios are linked to tests.");
  logInfo("✅ Adoption completed. Next steps:");
  logInfo("  1. specgate validate .          # validates every module listed");
  logInfo("  2. Replace the seeded proposals in each module's spec.md with real behaviour");
  logInfo("  3. specgate ci status          # what the CI gate checks, and what it lacks");
  installDetectedAgents(dir, { dryRun: opts.dryRun, skip: opts.noAgents }, logInfo);
  process.exit(0);
}

export class AdoptProjectCommand extends BaseCommand {
  public execute() {
    let rawArgs = this.args;
    if (rawArgs[0] === "adopt") rawArgs = rawArgs.slice(1);
    // `init` adopting in place has drawn its own header already.
    const headed = rawArgs.includes("--no-header");
    rawArgs = rawArgs.filter((a) => a !== "--no-header");
    const opts = parseArgs(rawArgs);
    if (!headed)
      process.stdout.write(ui.header("adopt", path.basename(path.resolve(opts.projectDir || "."))));
    const dir = opts.projectDir;

    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      fail(`Directory not found: ${dir}`, 2);
    }

    if (opts.scope) {
      const scopeDir = path.join(dir, opts.scope);
      if (!fs.existsSync(scopeDir) || !fs.statSync(scopeDir).isDirectory()) {
        fail(`--scope ${opts.scope}: no such folder in ${dir}. Nothing was written.`, 2);
      }
    }

    if (opts.monorepo) adoptMonorepo(dir, opts);

    if (fs.existsSync(path.join(dir, "spec.md"))) {
      fail(
        `${path.join(dir, "spec.md")} already exists — this repository looks spec-driven already.\n` +
          "Run `specgate status` to see what is left, `specgate check` to gate it,\n" +
          "or remove spec.md to re-adopt.",
        2
      );
    }

    const { written, skipped, capabilities, testCmd, fresh } = adoptOne(dir, opts);
    // The spec gate, as init installs it (REQ-455) — never over a CI file that exists.
    const gateWritten = installGate(dir, opts);
    // A new adoption starts with a generated matrix: nobody maintains it,
    // `done` and `new` write spec.md, and the gate keeps it honest.
    if (!opts.dryRun && !opts.keepMatrix && migrateToDerived(dir)) {
      logInfo("- Traceability: generated from spec.md, tags and tests (`specgate matrix`)");
    } else if (opts.dryRun && !opts.keepMatrix && needsUnionMerge(dir)) {
      // The matrix adopt writes is generated, and git merges it as a union (REQ-489).
      logInfo("[dry-run] write .gitattributes (the generated matrix merges as a union)");
    }

    logInfo("📋 Summary");
    logInfo(`- Files written: ${written}${opts.dryRun ? " (dry-run, nothing on disk)" : ""}`);
    logInfo(`- Files skipped (already present): ${skipped}`);
    if (capabilities.length > 0) {
      logInfo(
        `- Areas found in the code: ${capabilities.length} — ${capabilities.map((c) => c.id).join(", ")} (docs/specs/adoption.md, not requirements)`
      );
    }
    logWarn("This does not certify your code yet — it certifies the skeleton.");
    logInfo("  A green `validate` right now means the structure is in place, not that any");
    logInfo("  behaviour is covered. It starts meaning something when the requirements below");
    logInfo("  are real and their scenarios are linked to tests.");
    logInfo("✅ Adoption completed. Next steps:");
    logInfo("  1. specgate check               # the gate — should pass right now");
    // Most projects start from a plan (#94): when one is in place, drafting
    // it is the next thing to do; when the project is bare, say where it goes.
    const hasBrief = fs.existsSync(path.join(dir, "docs", "brief.md"));
    if (hasBrief) {
      logInfo(
        "  2. specgate propose --from-brief  # docs/brief.md → requirements, module by module"
      );
    } else if (capabilities.length > 0) {
      logInfo('  2. specgate new "<behaviour>"   # one per area in docs/specs/adoption.md');
    } else if (fresh) {
      logInfo('  2. specgate new "<behaviour>"   # the first thing the product should do');
      logInfo(
        "     or, from a plan: save it as docs/brief.md, then  specgate propose --from-brief"
      );
    } else {
      logInfo('  2. specgate new "<behaviour>"   # one requirement you already rely on');
      logInfo(
        "     or, from a plan: save it as docs/brief.md, then  specgate propose --from-brief"
      );
    }
    logInfo("  3. specgate status              # what each requirement still needs");
    logInfo("  4. specgate ci status           # what the CI gate checks, and what it lacks");
    const startup = startupTestAdvice(dir);
    if (startup) {
      logInfo("Keep a startup test in the suite: the gate is only as good as what the tests run.");
      logInfo(`  ${startup}`);
    }
    installDetectedAgents(dir, { dryRun: opts.dryRun, skip: opts.noAgents }, logInfo);
    // What is ready and what is not, saving what was detected (REQ-470).
    const ready = settle(
      dir,
      { detectedTest: testCmd, yes: !!opts.yes, dryRun: opts.dryRun, ci: ciGateOf(dir) },
      logInfo
    );
    // The CI file was written before the test command was saved: once it is,
    // the job reads it from the configuration, as `check` does here.
    if (gateWritten && !opts.dryRun && readHarnessConfig(dir)?.testCmd) refreshGate(dir);
    // REQ-663: the feature files' runner, by the stack.
    else if (!opts.dryRun) setUpBdd(dir);
    process.stdout.write(readinessText(ready));
    process.exit(0);
  }
}

/** The CI file that runs the spec gate, when one does. */
function ciGateOf(dir: string): string | null {
  for (const f of [
    ".github/workflows/spec-gate.yml",
    ".gitlab-ci.yml",
    "azure-pipelines.yml",
    "Jenkinsfile",
  ]) {
    const p = path.join(dir, f);
    if (fs.existsSync(p) && /specgate/.test(fs.readFileSync(p, "utf8"))) return f;
  }
  return null;
}

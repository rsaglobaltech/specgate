#!/usr/bin/env node
/**
 * `harness init` — scaffold `harness.config.yaml` and `.harness/prompt-prefix.md`.
 *
 * The config was documented in the tutorial and named in `harness run`'s own
 * error message ("set `agent:` in harness.config.yaml") long before anything
 * created it, so every project had to hand-copy it out of a guide. A tool that
 * documents a config file and never writes one is asking its users to do the
 * scaffolder's job.
 *
 * Usage:
 *   specgate harness init [--project-dir <dir>] [--test-cmd <cmd>]
 *                                       [--force] [--stdout] [--json]
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { renderTemplate } from "../../packages/core/src/domain/PackSpec";
import { parseYamlLite } from "../../packages/core/src/domain/YamlLite";
import { resolveProjectDir } from "../lib/project-root";
import { agentIo, wantsJson } from "../lib/agent";
import { error, info, warning, errorMessage } from "../lib/diagnostics";
import { BaseCommand } from "../lib/command";
import {
  detectTestCommand as detectSharedTestCommand,
  hasGherkinRunner as detectGherkinRunner,
} from "../../packages/core/src/domain/TestCommand";
import * as ui from "../lib/ui";

const ROOT_DIR = path.resolve(__dirname, "..", "..", "..");
const TEMPLATES = path.join(ROOT_DIR, "templates", "harness");

const CONFIG_FILE = "harness.config.yaml";
const PREFIX_FILE = path.join(".harness", "prompt-prefix.md");

const NULL_SHAPE = { projectDir: null, files: [] };

/**
 * Guess the project's extra gate from the build file that is actually present,
 * or `null` when nothing gives it away.
 *
 * `null` matters more than the guesses. `test_cmd` is an *additional* gate —
 * `harness run` always runs `validate --strict` first — so leaving it
 * unset is safe, while filling it with a placeholder is not. A placeholder
 * like `echo "set this"` exits 0, which is a gate that passes unconditionally:
 * the harness would mark requirements done without ever running a test. A
 * freshly scaffolded project has no build file yet precisely because no code
 * exists, so this is the common case, not the edge one.
 */
/**
 * What a fresh worktree needs before anything runs in it: the dependency
 * install the lockfile pins. `null` when nothing here says.
 */
export function detectSetupCommand(projectDir: string): string {
  const has = (f: string) => fs.existsSync(path.join(projectDir, f));
  return has("package-lock.json")
    ? "npm ci --silent --no-audit --no-fund"
    : has("pnpm-lock.yaml")
      ? "pnpm install --frozen-lockfile"
      : has("yarn.lock")
        ? "yarn install --frozen-lockfile"
        : "";
}

export function setupCommand(projectDir: string): string {
  const cmd = detectSetupCommand(projectDir);
  return cmd
    ? `setup_cmd: "${cmd}"`
    : '# setup_cmd: "npm ci"   # ← run in each fresh worktree before the agent';
}

export function detectTestCommand(projectDir: string) {
  // One detector, shared with `adopt`/`onboard`. They used to disagree on the
  // same pom.xml — `./mvnw -B test` there, `mvn -B test` here — which a cold
  // evaluator found by running both. `preferVerify` is the one intentional
  // difference, and it is an argument so that it stays intentional.
  return detectSharedTestCommand(
    {
      exists: (rel) => fs.existsSync(path.join(projectDir, rel)),
      read: (rel) => {
        try {
          return fs.readFileSync(path.join(projectDir, rel), "utf8");
        } catch {
          return null;
        }
      },
    },
    { preferVerify: true }
  );
}

/**
 * The files `harness init` writes, as `{ dest, body }`. Shared with
 * `init`/`adopt`, which write them when they detect a test command: `init`
 * printed "Test command: npm test" and the very next `check` said "No test
 * command configured" (reservas_app, #44). One renderer, so a later
 * `harness init` finds the same bytes and reports no conflict.
 */
/**
 * The JVM frameworks whose real application context no unit test boots on its
 * own. FinCore did not start for a whole module while `check` and CI were
 * green: every test replaced the SMS sender and the clock, so none built the
 * real context (#78). `@QuarkusTest` boots the application, so in Quarkus the
 * line only asks to keep one test free of mocks.
 */
export function startupTestAdvice(projectDir: string): string | null {
  const read = (f: string) => {
    try {
      return fs.readFileSync(path.join(projectDir, f), "utf8");
    } catch {
      return "";
    }
  };
  const build = read("pom.xml") + read("build.gradle") + read("build.gradle.kts");
  if (/spring-boot|org\.springframework\.boot/.test(build)) {
    return (
      "A test boots the real application context with no test doubles (`@SpringBootTest` " +
      "without `@MockBean`, `@Primary` replacements or test profiles): a bean that only " +
      "production wires can break startup while every other test is green."
    );
  }
  if (/quarkus/.test(build)) {
    return (
      "At least one `@QuarkusTest` runs with no `@Mock` or `@InjectMock` replacements, so " +
      "the application starts with the beans it ships with."
    );
  }
  return null;
}

export function harnessFiles(
  projectDir: string,
  testCmd: string | null
): Array<{ dest: string; body: string }> {
  // Rendered into the config as a live key when known, and as a commented-out
  // one when not — see detectTestCommand for why a placeholder would be worse
  // than an absent key.
  // Shared with `doctor`, which used to call a Gherkin quality check
  // "every scenario runnable" in projects where nothing runs one.
  const hasGherkinRunner = detectGherkinRunner({
    exists: (rel) => fs.existsSync(path.join(projectDir, rel)),
    read: (rel) => {
      try {
        return fs.readFileSync(path.join(projectDir, rel), "utf8");
      } catch {
        return null;
      }
    },
  });

  const vars = {
    PROJECT_NAME: projectName(projectDir),
    STEP_DEFS_LINE: hasGherkinRunner
      ? "- `features/step_definitions/**` and `features/support/**` — step definitions\n" +
        "  are code, not specification. This is the one place inside `features/` you\n" +
        "  own."
      : "\nThis project has no Gherkin runner, so nothing executes a `.feature` here.\n" +
        "The scenarios are the specification and your tests are the proof: write a\n" +
        "test per scenario that asserts what it says, in the project's own test\n" +
        "framework, and mention the requirement and scenario ids in it\n" +
        "(`REQ-NNN SCN-NNN`) — that mention is the link. Do not add a BDD runner.",
    SCENARIO_STEP: hasGherkinRunner
      ? "2. Write or extend the step definitions so the scenario fails **for the right\n" +
        "   reason** — a missing implementation, not a typo in a step."
      : "2. Write a test per scenario, mentioning its ids, so it fails **for the right\n" +
        "   reason** — a missing implementation, not a typo in the test.",
    SETUP_CMD_LINE: setupCommand(projectDir),
    TEST_CMD_LINE: testCmd
      ? `test_cmd: "${testCmd}"`
      : '# test_cmd: "npm test"   # ← set this once the project has a test command',
    GATE_COMMAND: testCmd
      ? `${testCmd}\n   specgate validate . --strict`
      : "specgate validate . --strict",
    STARTUP_TEST_LINE: (() => {
      const advice = startupTestAdvice(projectDir);
      return advice ? `\n- ${advice}` : "";
    })(),
  };

  return [
    {
      dest: CONFIG_FILE,
      body: renderTemplate(
        fs.readFileSync(path.join(TEMPLATES, "harness.config.yaml.tpl"), "utf8"),
        vars
      ),
    },
    {
      dest: PREFIX_FILE,
      body: renderTemplate(
        fs.readFileSync(path.join(TEMPLATES, "prompt-prefix.md.tpl"), "utf8"),
        vars
      ),
    },
  ];
}

/**
 * The gate builds too, when the project has a `build` script. In the
 * reservas_app pilot a requirement passed typecheck and tests and broke `next
 * build`; nothing in the gate built, so it shipped (#62). Only added to a
 * detected npm command — an explicit --test-cmd is taken as written.
 */
export function withBuild(projectDir: string, testCmd: string | null): string | null {
  if (!testCmd || !/^npm /.test(testCmd) || /npm run build/.test(testCmd)) return testCmd;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf8"));
    return pkg.scripts && typeof pkg.scripts.build === "string"
      ? `${testCmd} && npm run build`
      : testCmd;
  } catch {
    return testCmd;
  }
}

export function projectName(projectDir: string): string {
  const specPath = path.join(projectDir, "spec.md");
  if (fs.existsSync(specPath)) {
    const heading = /^#\s+(.+)$/m.exec(fs.readFileSync(specPath, "utf8"));
    if (heading) return heading[1].trim();
  }
  return path.basename(projectDir);
}

function usage() {
  process.stdout.write(
    "\n  🤖 harness init — scaffold the harness configuration\n\n" +
      "  USAGE\n" +
      "    specgate harness init [options]\n\n" +
      "  WRITES\n" +
      `    ${CONFIG_FILE}        agent, gate, retries, CI mode\n` +
      `    ${PREFIX_FILE}   Role / Active Project Boundary / Execution Policy\n\n` +
      "  OPTIONS\n" +
      "    --project-dir <dir>  Project root (auto-detected from cwd if omitted).\n" +
      "    --test-cmd <cmd>     The gate. Detected from the build files if omitted.\n" +
      "    --force              Overwrite files that already exist.\n" +
      "    --stdout             Print both files instead of writing them.\n" +
      "    --merge-drivers      Only register the merge drivers in this clone's git config;\n" +
      "                         every developer's clone needs them once. Writes no other file.\n" +
      "    --json               Machine-readable output.\n" +
      "    -h, --help           Show this help.\n\n"
  );
}

/** Parsed command-line options for this command. */
export interface HarnessInitOptions {
  projectDir: string;
  testCmd: string | null;
  force: boolean;
  stdout: boolean;
  /** Only register the merge drivers in this clone (REQ-172). */
  mergeDrivers: boolean;
  json: boolean;
}

function parseArgs(argv: string[]): HarnessInitOptions {
  const opts: HarnessInitOptions = {
    projectDir: ".",
    testCmd: null,
    force: false,
    stdout: false,
    mergeDrivers: false,
    json: wantsJson(argv),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--project-dir" && argv[i + 1]) opts.projectDir = argv[++i];
    else if (a === "--test-cmd" && argv[i + 1]) opts.testCmd = argv[++i];
    else if (a === "--force") opts.force = true;
    else if (a === "--stdout") opts.stdout = true;
    else if (a === "--merge-drivers") opts.mergeDrivers = true;
    else if (a === "--json") continue;
    else if (a === "--format" && argv[i + 1] === "json") i++;
    else if (a === "--help" || a === "-h") {
      usage();
      process.exit(0);
    } else {
      process.stderr.write(`Unknown argument: ${a}\n`);
      usage();
      process.exit(2);
    }
  }
  return opts;
}

// Keys `harness init` knows how to fill in. A file holding anything else was
// written by hand for a purpose this command cannot see, so it is not merged.
const MERGEABLE_KEYS = new Set([
  "harness_version",
  "agent",
  "agent_profile",
  "test_cmd",
  // Written by adopt and migrate bdd (REQ-663), and by config set: merged, never "already present".
  "bdd_cmd",
  "arch_cmd",
  "setup_cmd",
  "max_attempts",
  "concurrency",
  "push",
  "remote",
  "pr_cmd",
  "prompt_prefix",
  "prompt_prefix_file",
  "attempt_profiles",
  "review_profile",
  "roles",
  "max_cost_usd",
  "protected_paths",
  "protected_paths_extra",
  "allow_paths",
  "message_report",
  "prompt_precedents",
  "prompt_profile",
  "adversary_profile",
]);

function topLevelKeys(yaml: string): string[] | null {
  try {
    const parsed = parseYamlLite(yaml);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return Object.keys(parsed);
  } catch {
    return null;
  }
}

/**
 * `config set test_cmd` writes a two-line harness.config.yaml (#68), and
 * `harness init` then refused it as "already present" and asked for --force,
 * which would have thrown the chosen test command away (#71). An existing file
 * made only of keys this command understands is merged instead: every value
 * already there is kept as written, and only the keys it lacks are appended.
 * Returns null when the file cannot be merged safely.
 */
export function mergeHarnessConfig(
  existing: string,
  generated: string
): { body: string; added: string[] } | null {
  const have = topLevelKeys(existing);
  const want = topLevelKeys(generated);
  if (!have || !want || have.some((k) => !MERGEABLE_KEYS.has(k))) return null;
  const missing = want.filter((k) => !have.includes(k));
  if (missing.length === 0) return { body: existing, added: [] };
  const lines = generated.split("\n");
  const added: string[] = [];
  for (const key of missing) {
    const at = lines.findIndex((l) => l.startsWith(`${key}:`));
    if (at === -1) continue;
    added.push(lines[at]);
    for (let i = at + 1; i < lines.length && /^\s+\S/.test(lines[i]); i++) added.push(lines[i]);
  }
  const base = existing.endsWith("\n") ? existing : `${existing}\n`;
  return {
    body: `${base}# Added by \`specgate harness init\`; the settings above were kept.\n${added.join("\n")}\n`,
    added: missing,
  };
}

export class InitCommand extends BaseCommand {
  public execute() {
    let argv = this.args;
    // Reachable as `harness init …` through the dispatcher, or directly.
    if (argv[0] === "harness") argv = argv.slice(1);
    if (argv[0] === "init") argv = argv.slice(1);

    const opts = parseArgs(argv);
    const io = agentIo(opts.json);

    let projectDir;
    try {
      projectDir = resolveProjectDir(opts.projectDir);
    } catch (err) {
      io.usage(NULL_SHAPE, [
        error("no_project", errorMessage(err), {
          fix: "Run from inside a spec-driven project, or pass --project-dir <path>.",
        }),
      ]);
      return;
    }

    // A developer's clone needs the drivers, not the harness files (REQ-172).
    if (opts.mergeDrivers) {
      const problem = installMergeDriver(projectDir);
      const status = problem
        ? [problem]
        : [
            info(
              "merge_driver_registered",
              "Parallel branches no longer collide on the traceability matrix or on capability specs: the drivers are in this clone's git config.",
              { target: ".gitattributes" }
            ),
          ];
      io.emit({ projectDir, testCmd: null, files: [], status }, () => {
        process.stdout.write(ui.header("harness init --merge-drivers"));
        for (const d of status) {
          const say = d.severity === "warning" ? ui.warn : ui.ok;
          process.stdout.write(say(d.message));
          if (d.fix) process.stdout.write(ui.fix(d.fix));
        }
      });
      return;
    }

    const configPath = path.join(projectDir, CONFIG_FILE);
    const existingConfig = fs.existsSync(configPath) ? fs.readFileSync(configPath, "utf8") : null;
    let keptTestCmd: string | null = null;
    if (existingConfig !== null && !opts.force && !opts.testCmd) {
      try {
        const parsed = parseYamlLite(existingConfig);
        if (parsed && parsed.test_cmd !== undefined) keptTestCmd = String(parsed.test_cmd);
      } catch {
        keptTestCmd = null;
      }
    }
    const testCmd =
      opts.testCmd || keptTestCmd || withBuild(projectDir, detectTestCommand(projectDir));
    const outputs = harnessFiles(projectDir, testCmd);
    let merged: string[] | null = null;
    if (existingConfig !== null && !opts.force && !opts.stdout) {
      const config = outputs.find((o) => o.dest === CONFIG_FILE);
      const result = config ? mergeHarnessConfig(existingConfig, config.body) : null;
      if (config && result) {
        config.body = result.body;
        merged = result.added;
      }
    }

    if (opts.stdout) {
      io.emit({ projectDir, testCmd, files: outputs.map((o) => o.dest) }, () => {
        for (const out of outputs) {
          process.stdout.write(
            `# ── ${out.dest} ${"─".repeat(Math.max(0, 60 - out.dest.length))}\n`
          );
          process.stdout.write(out.body);
          process.stdout.write("\n");
        }
      });
      return;
    }

    // A file that already holds exactly what this would write is not a
    // conflict: `init` writes the config when it detects a test command.
    const same = (o: { dest: string; body: string }) => {
      try {
        return fs.readFileSync(path.join(projectDir, o.dest), "utf8") === o.body;
      } catch {
        return false;
      }
    };
    // The prefix is the project's voice, and the next steps say to edit it: an
    // edited one is kept, not a conflict. Re-running init to register the merge
    // drivers used to refuse over it, and `--force` threw the edit away (REQ-178).
    const keptPrefix =
      !opts.force &&
      fs.existsSync(path.join(projectDir, PREFIX_FILE)) &&
      outputs.some((o) => o.dest === PREFIX_FILE && !same(o));
    const existing = outputs
      .filter((o) => !same(o))
      .filter((o) => !(merged && o.dest === CONFIG_FILE))
      .filter((o) => !(keptPrefix && o.dest === PREFIX_FILE))
      .map((o) => o.dest)
      .filter((dest) => fs.existsSync(path.join(projectDir, dest)));
    if (existing.length > 0 && !opts.force) {
      io.fail({ ...NULL_SHAPE, projectDir }, [
        error("harness_config_exists", `Already present: ${existing.join(", ")}`, {
          target: existing[0],
          fix: "Re-run with --force to overwrite, or --stdout to print and merge by hand.",
        }),
      ]);
      return;
    }

    const written: string[] = [];
    for (const out of outputs) {
      if (merged && merged.length === 0 && out.dest === CONFIG_FILE) continue;
      if (keptPrefix && out.dest === PREFIX_FILE) continue;
      const abs = path.join(projectDir, out.dest);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, out.body, "utf8");
      written.push(out.dest);
    }

    // Registered here because this is where a project is set up to run the
    // harness, and the driver only matters once branches come back in parallel.
    const driverProblem = installMergeDriver(projectDir);

    const status = [
      ...(merged
        ? [
            info(
              "harness_config_merged",
              merged.length > 0
                ? `${CONFIG_FILE} already existed: its settings were kept and ${merged.join(", ")} added.`
                : `${CONFIG_FILE} already existed and has every setting; it was left as it was.`,
              { target: CONFIG_FILE, fix: "Use --force to replace it with the generated file." }
            ),
          ]
        : []),
      ...(keptPrefix
        ? [
            info(
              "harness_prefix_kept",
              `${PREFIX_FILE.split(path.sep).join("/")} already existed with your edits: it was kept as it is.`,
              {
                target: PREFIX_FILE,
                fix: "Use --force to replace it with the generated prefix.",
              }
            ),
          ]
        : []),
      info("harness_agent_unset", "No agent is configured, deliberately.", {
        fix: 'Pass it explicitly: specgate harness run --req REQ-001 --agent "<cmd> < {prompt_file}"',
      }),
    ];
    if (driverProblem) status.push(driverProblem);
    else
      status.push(
        info(
          "merge_driver_registered",
          "Parallel branches no longer collide on the traceability matrix or on capability specs: the rules are in .gitattributes, the drivers in this clone's git config.",
          {
            target: ".gitattributes",
            fix: "Commit .gitattributes. Every other clone and CI runs `specgate harness init --merge-drivers` once to register the drivers in its own git config.",
          }
        )
      );

    if (!testCmd) {
      status.push(
        warning(
          "harness_test_cmd_unset",
          "No test command detected, so `test_cmd` is commented out.",
          {
            target: CONFIG_FILE,
            fix: "Set it once the project has one. Until then the gate is `validate . --strict` alone, which is a real gate — a placeholder that exits 0 would not be.",
          }
        )
      );
    }

    io.emit(
      {
        projectDir,
        testCmd,
        files: written,
        status,
      },
      () => {
        const out = process.stdout;
        out.write(ui.header("harness init"));
        for (const file of written) out.write(ui.fileLine("added", file));
        for (const d of status) {
          if (d.code === "harness_config_merged" || d.code === "harness_prefix_kept") {
            out.write(ui.info(d.message));
          }
        }
        // Warnings only reached `--json` before, so a text-mode user learned
        // that a tracked file had changed from `git status` instead of from the
        // command that changed it.
        for (const d of status) {
          if (d.severity !== "warning") continue;
          process.stderr.write(ui.warn(d.message));
          if (d.fix) process.stderr.write(ui.fix(d.fix));
        }
        out.write(
          "\n" +
            ui.ok(ui.bold("Harness configured")) +
            ui
              .kv(
                "gate",
                `validate . --strict${testCmd ? ` + ${testCmd}` : ui.muted(" (no test command detected)")}`,
                8
              )
              .replace(/^ {2}/, "     ") +
            ui
              .kv("agent", ui.muted("not set — that is your choice and your credentials"), 8)
              .replace(/^ {2}/, "     ") +
            ui.steps("Next", [
              "Read .harness/prompt-prefix.md and make it sound like your team",
              ["specgate harness prompt REQ-001", "see it before paying for it"],
              'specgate harness run --req REQ-001 --agent "<cmd> < {prompt_file}"',
            ])
        );
      }
    );
  }
}

// ── the merge drivers ────────────────────────────────────────────

/** What `.gitattributes` must say for git to route the matrix to our driver. */
export const MERGE_DRIVER_NAME = "specgate-matrix";
export const GITATTRIBUTES_LINE = `docs/specs/traceability.md merge=${MERGE_DRIVER_NAME}`;

/** One merge driver: the files it owns, the hidden command git runs, and why. */
export interface MergeDriver {
  name: string;
  pattern: string;
  command: string;
  title: string;
  /** The `.gitattributes` comment above its line. */
  comment: string;
  /** What doctor says when it is registered. */
  healthy: string;
}

export const MERGE_DRIVERS: MergeDriver[] = [
  {
    name: MERGE_DRIVER_NAME,
    pattern: "docs/specs/traceability.md",
    command: "merge-traceability",
    title: "specgate traceability matrix merge",
    comment:
      "# Merge the traceability matrix row by row, so parallel harness\n" +
      "# branches do not collide on adjacent rows. Needs the driver registered:\n",
    healthy: "traceability.md merges row by row",
  },
  {
    // REQ-166: two tickets archiving into one capability.
    name: "specgate-spec",
    pattern: "docs/specs/capabilities/*/spec.md",
    command: "merge-capability-spec",
    title: "specgate capability spec merge",
    comment:
      "# Merge capability specs requirement by requirement, so two tickets that\n" +
      "# archive into the same capability do not collide. Needs the driver registered:\n",
    healthy: "capability specs merge requirement by requirement",
  },
];

export const attributesLine = (d: MergeDriver) => `${d.pattern} merge=${d.name}`;

/**
 * The command git runs for a driver: `node <file> [args] %O %A %B` while
 * `file` is there, and git's own line merge once it is not (REQ-169).
 *
 * Without a `node_modules` of its own, Maven for one, a project's driver runs
 * this machine's copy of specgate, and copies go away: an npx cache cleared, a
 * global install upgraded. `node` then fails, and git stops the merge with the
 * file holding our side alone — no markers, the other side's text gone from it,
 * and `git add` keeps it that way. Falling back to `git merge-file` leaves the
 * same markers git would have left without the driver.
 *
 * `file` is written as the shell should read it (quoted when it is a path
 * with spaces); the script is single-quoted, so it holds no single quote.
 */
export function driverCommand(file: string, args: string[] = []): string {
  const script =
    "o=$1; a=$2; b=$3; f=$4; shift 3; " +
    'if [ -f "$f" ]; then exec node "$@" "$o" "$a" "$b"; fi; ' +
    'echo "specgate: merge driver $f not found, so this file was merged by lines. ' +
    'Fix: run specgate harness init --merge-drivers." >&2; ' +
    'exec git merge-file -L ours -L base -L theirs "$a" "$o" "$b"';
  return `sh -c '${script}' specgate-merge %O %A %B ${[file, ...args].join(" ")}`;
}

/**
 * Register the row-wise merge driver for `docs/specs/traceability.md`.
 *
 * Parallel harness runs produce one branch per requirement, each flipping its
 * own row. Git merges by lines and needs an unchanged line between two changed
 * regions, so two edits one row apart collide even though they are independent
 * — measured: rows 1 and 2 conflict, rows 1 and 5 do not. The driver merges by
 * row instead. See `packages/core/src/domain/TraceabilityMerge.ts`.
 *
 * This takes two halves, and only the first is committed:
 *
 *   - `.gitattributes` routes the file. It is part of the repository, so every
 *     clone gets it.
 *   - `merge.specgate-matrix.driver` is **local git config**, which nothing can
 *     commit. Each clone and each CI job registers it, and that is why
 *     `specgate doctor` checks for the gap.
 *
 * Without the config git falls back to its built-in merge — the conflict a
 * project has today. That fallback is deliberate: an unregistered checkout is
 * never silently wrong, only unhelped, so this can be adopted one clone at a
 * time.
 *
 * @returns a diagnostic when the driver could not be registered, else null
 */
export function installMergeDriver(projectDir: string) {
  const attributesPath = path.join(projectDir, ".gitattributes");
  const existing = fs.existsSync(attributesPath) ? fs.readFileSync(attributesPath, "utf8") : "";

  // A path the project already routes elsewhere keeps its rule: the last
  // matching line wins, and a generated matrix is `merge=union` on purpose
  // (ADR-0036), so the row driver appended after it would take that away.
  const routedElsewhere = (d: MergeDriver) =>
    existing
      .split("\n")
      .some(
        (l) =>
          l.trim().split(/\s+/)[0] === d.pattern &&
          /merge=/.test(l) &&
          !l.includes(`merge=${d.name}`)
      );
  const drivers = MERGE_DRIVERS.filter((d) => !routedElsewhere(d));

  let appendedToTracked = false;
  for (const d of drivers) {
    const current = fs.existsSync(attributesPath) ? fs.readFileSync(attributesPath, "utf8") : "";
    if (current.includes(attributesLine(d))) continue;
    // `.gitattributes` is committed, so appending to it changes a file the
    // whole team shares. A cold evaluator found this the way you always find a
    // silent write — in `git status`, after the fact — so the command says it.
    appendedToTracked ||= existing !== "";
    const separator = current === "" || current.endsWith("\n") ? "" : "\n";
    fs.appendFileSync(
      attributesPath,
      `${separator}${d.comment}` +
        `#   specgate harness init --project-dir .\n` +
        `${attributesLine(d)}\n`,
      "utf8"
    );
  }

  // How the driver is addressed decides whether it works on anybody else's
  // clone.
  //
  // It used to be `node "/Users/someone/.../merge-traceability.js"` — the path
  // of whichever checkout ran `harness init` — while `.gitattributes` said
  // `merge=specgate-matrix` and was committed. A cold evaluator found the pair: a
  // shared rule pointing at a directory that exists on one laptop.
  //
  // A project that has specgate in its own `node_modules` can be addressed
  // relatively, which every clone reproduces when it installs. Otherwise the
  // running CLI's own path is the only thing that works here and now — and
  // then the command says out loud that it is local, rather than leaving the
  // next person to find out during a merge.
  const localBin = path.join(
    projectDir,
    "node_modules",
    "@rsaglobaltech",
    "specgate",
    "bin",
    "specgate.js"
  );
  const driverIsPortable = fs.existsSync(localBin);
  const commandFor = (d: MergeDriver) =>
    driverIsPortable
      ? driverCommand("node_modules/@rsaglobaltech/specgate/bin/specgate.js", [d.command])
      : driverCommand(JSON.stringify(path.join(__dirname, "..", `${d.command}.js`)));

  const gitConfig = (key: string, value: string) =>
    spawnSync("git", ["-C", projectDir, "config", key, value], { encoding: "utf8" });

  // Order matters, and getting it wrong is worse than not doing it at all.
  //
  // Git has three states for a driver named in .gitattributes:
  //
  //   neither `name` nor `driver` set  → falls back to the built-in merge.
  //                                      A fresh clone is here, and it is fine.
  //   `name` set, `driver` missing     → `fatal: custom merge driver
  //                                      specgate-matrix lacks command line`. The
  //                                      file cannot be merged AT ALL — worse
  //                                      than the conflict this feature exists
  //                                      to remove.
  //   both set                         → the driver runs.
  //
  // So `driver` goes in first and `name` only follows if it landed; and if it
  // did not, any stale `name` is removed rather than left pointing at nothing.
  for (const d of drivers) {
    const driverCommand = commandFor(d);
    const configured = gitConfig(`merge.${d.name}.driver`, driverCommand);

    if (configured.status !== 0) {
      spawnSync("git", ["-C", projectDir, "config", "--unset", `merge.${d.name}.name`], {
        encoding: "utf8",
      });
      return warning(
        "merge_driver_not_registered",
        `Could not register the ${d.title} driver in git config.`,
        {
          target: ".gitattributes",
          fix:
            `Run it by hand inside the project:\n` +
            `  git config merge.${d.name}.driver ${JSON.stringify(driverCommand)}\n` +
            `Until then git merges ${d.pattern} by lines, which conflicts when two ` +
            "parallel branches touch neighbouring lines.",
        }
      );
    }

    gitConfig(`merge.${d.name}.name`, d.title);
  }

  if (!driverIsPortable) {
    return warning(
      "merge_driver_is_machine_local",
      "The merge driver points at this machine's copy of specgate.",
      {
        target: ".gitattributes",
        fix:
          "`.gitattributes` is committed and names the driver; the driver itself is " +
          "local git config, so every other clone and CI runner must run `specgate " +
          "harness init --merge-drivers` once or git falls back to its built-in merge (safe, just " +
          "noisier on parallel branches).\n" +
          "To make it reproducible instead, add specgate to the project: " +
          "`npm i -D @rsaglobaltech/specgate` and re-run this — the driver is then " +
          "a path inside node_modules that every clone rebuilds." +
          (appendedToTracked ? "\nThis also appended to your existing .gitattributes." : ""),
      }
    );
  }

  if (appendedToTracked) {
    return warning(
      "gitattributes_modified",
      "Appended a merge rule to your existing .gitattributes — a tracked file.",
      {
        target: ".gitattributes",
        fix: "Review and commit it. The rule is shared; the driver behind it is per-clone.",
      }
    );
  }
  return null;
}

if (require.main === module) new InitCommand(process.argv.slice(2)).execute();

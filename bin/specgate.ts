#!/usr/bin/env node

import * as fs from "fs";
import * as path from "path";
import { spawnSync } from "child_process";

const rootDir = path.resolve(__dirname, "..", "..");
const distScripts = path.join(__dirname, "..", "scripts");
const packageJson = require(path.join(rootDir, "package.json"));
const VERSION: string = packageJson.version || "0.0.0";
import { ICommand } from "../scripts/lib/command";
import { SURFACE, helpRows, coreHelpRows, hiddenCommandCount } from "../scripts/lib/surface";
import type { Command, HelpSection } from "../scripts/lib/surface";
import { findProjectRoot } from "../scripts/lib/project-root";
import { commandHelpJson, helpIndexJson } from "../scripts/lib/help-json";

/** Resolve a registry row's `script` segments to a path under dist/scripts. */
function resolveScript(segments: string[]): string {
  return path.join(distScripts, ...segments);
}

// ── Pretty output helpers ─────────────────────────────────────────────────────────

import { c, sym } from "../scripts/lib/ui";

function info(msg: string): void {
  process.stdout.write(`  ${c.note}${sym.info}${c.reset}  ${msg}\n`);
}

function error(msg: string): void {
  process.stderr.write(`  ${c.bad}${sym.fail}${c.reset}  ${msg}\n`);
}

function banner(): string {
  return (
    `\n` +
    `  ${c.brand}${sym.brand}${c.reset} ${c.bold}specgate${c.reset}  ${c.muted}v${VERSION}${c.reset}\n` +
    `    ${c.muted}Your agent can't say done without a test that proves it — and a test that proves nothing fails.${c.reset}\n`
  );
}

/** `Every day ────────` — the help's sections, in the same shape as every command's. */
function section(title: string): string {
  const rule = sym.line.repeat(Math.max(4, 44 - Array.from(title).length));
  return `\n  ${c.bold}${title}${c.reset} ${c.muted}${rule}${c.reset}\n`;
}

/**
 * One command of the help: its icon, its name, what it does. Icons are emoji
 * with default emoji presentation, so every one takes two columns and the
 * names line up (`surface.ts` keeps to that set).
 */
function cmd(emoji: string, name: string, summary: string, pad = 16): string {
  const visible = Array.from(name).length;
  const padding = " ".repeat(Math.max(1, pad - visible));
  return `    ${emoji}  ${c.accent}${name}${c.reset}${padding}${c.muted}${summary}${c.reset}\n`;
}

function flag(name: string, summary: string, pad = 18): string {
  const visible = Array.from(name).length;
  const padding = " ".repeat(Math.max(1, pad - visible));
  return `    ${c.accent}${name}${c.reset}${padding}${c.muted}${summary}${c.reset}\n`;
}

function example(line: string, comment?: string): string {
  const prefix = comment ? `    ${c.muted}# ${comment}${c.reset}\n` : "";
  return `${prefix}    ${c.muted}$${c.reset} ${line}\n`;
}

/**
 * The worked examples of `--help --all`. Prose, not surface: they are chosen
 * for what they teach, so they are declared here rather than derived.
 */
const EXAMPLES =
  example(`npx @rsaglobaltech/specgate@latest init`, "Generate a new project (wizard)") +
  example(
    `npx @rsaglobaltech/specgate@latest adopt --project-dir ./my-existing-repo`,
    "Adopt SDD on an existing codebase"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest init --config ./project.config --out ./projects`,
    "Generate a new project from a config file"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest validate ./projects/my-app --strict`,
    "Validate with the gate"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest expand --pack-root ./domain-packs \\\n        --pack parking-management/backend --project-dir ./projects/my-app \\\n        --var PROJECT_NAME="My App" --var PROJECT_SLUG=my-app --var DOMAIN="parking ops"`,
    "Apply a local pack"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest expand --pack-repo https://github.com/acme/parking-specops.git \\\n        --pack-version v0.1.0 --pack backend --project-dir ./projects/smart-parking \\\n        --var PROJECT_NAME="Smart Parking"`,
    "Apply a remote pack pinned to a git tag"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest specops sync --project-dir ./projects/smart-parking`,
    "Re-expand everything in .specops.lock / specops.config.yaml"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest specops diff --project-dir ./projects/smart-parking --pack-version v0.2.0`,
    "Preview a version bump"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest plan --project-dir ./projects/smart-parking`,
    "Show what requirements still need work"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest plan --project-dir ./projects/smart-parking --format json`,
    "Same, machine-readable for AI agents"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest done REQ-007 --check`,
    "Mark REQ-007 Implemented (after validate passes)"
  ) +
  example(
    `npx @rsaglobaltech/specgate@latest pack init --out ./domain-packs --name "Billing Backend" --type contracts`,
    "Scaffold a contracts-flavoured pack"
  );

/**
 * The daily loop, narrowed.
 *
 * The surface grew past thirty, which is more than anyone reads. A new user
 * needs `init` once, then lives in propose → apply → status → archive, with
 * `check` in CI (ADR-0035). Everything else is real but not first —
 * `--help --all` shows it, and `specgate config set profile full` makes that
 * the default.
 *
 * Both help profiles are rendered from the surface registry, so a command
 * cannot exist without appearing in one of them or being deliberately absent
 * from both.
 */
function renderGroups(groups: HelpSection[]): string {
  return groups
    .map((g) => section(g.title) + g.rows.map((r) => cmd(r.icon, r.label, r.summary)).join(""))
    .join("");
}

function usageCore() {
  process.stdout.write(
    banner() +
      section("Usage") +
      `    ${c.accent}specgate${c.reset} ${c.bold}<command>${c.reset} [options]     ${c.muted}specgate <command> --help  for its options${c.reset}\n` +
      renderGroups(coreHelpRows()) +
      section("Examples") +
      example(`npx @rsaglobaltech/specgate@latest init`, "Existing repo or empty directory") +
      example(`specgate propose add-dynamic-pricing`, "An idea becomes a change") +
      example(`specgate propose --from-brief`, "Your plan is in docs/brief.md") +
      example(`specgate apply`, "The next requirement, through the gate") +
      example(`specgate archive add-dynamic-pricing`, "Every requirement in it delivered") +
      section("More") +
      `    ${c.muted}${hiddenCommandCount()} more commands cover packs, automation, agents and reporting.${c.reset}\n` +
      `    ${c.accent}specgate config set profile full${c.reset}${c.muted}     make the full list the default${c.reset}\n` +
      `    ${c.accent}specgate --help --all${c.reset}${c.muted}                show every command${c.reset}\n` +
      "\n"
  );
}

/**
 * `core` unless the project says otherwise. Read from .specgate/config.json so a
 * team that lives in the full surface is not re-narrowed on every invocation.
 */
function helpProfile(): string {
  if (process.env.SPECGATE_PROFILE) return process.env.SPECGATE_PROFILE;
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), ".specgate", "config.json"), "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.profile === "string") return parsed.profile;
  } catch {
    // No config, unreadable, or malformed — core is the safe default.
  }
  return "core";
}

/** Called only for a row that groups sub-commands. */
function groupUsage(row: Command) {
  let out = `\n  ${c.brand}${sym.brand}${c.reset} ${c.bold}specgate ${row.name}${c.reset} <sub-command> [options]\n`;
  out += section("Sub-commands");
  for (const s of row.subcommands!) {
    const summary = (s.help && s.help.summary) || (row.help && row.help.summary) || "";
    out += cmd((s.help && s.help.icon) || "·", `${row.name} ${s.name}`, summary, 20);
  }
  out += `\n  ${c.muted}specgate ${row.name} <sub-command> --help  for its own options${c.reset}\n\n`;
  process.stdout.write(out);
}

function usage(opts?: { all?: boolean }) {
  if (opts && opts.all) return usageFull();
  if (helpProfile() === "full") return usageFull();
  return usageCore();
}

function usageFull() {
  process.stdout.write(
    banner() +
      section("Usage") +
      `    ${c.accent}specgate${c.reset} ${c.bold}<command>${c.reset} [options]     ${c.muted}specgate <command> --help  for its options${c.reset}\n` +
      renderGroups(helpRows()) +
      section("Global flags") +
      flag("-h, --help", "Show this help.") +
      flag("-v, --version", "Show CLI version.") +
      section("Examples") +
      EXAMPLES +
      section("Learn more") +
      `    📖  ${c.muted}How-to guide   ${c.reset}${c.underline}https://github.com/rsaglobaltech/specgate/blob/main/docs/how-to.md${c.reset}\n` +
      `    🌐  ${c.muted}Documentation  ${c.reset}${c.underline}https://rsaglobaltech.github.io/specgate/${c.reset}\n` +
      `    🐞  ${c.muted}Report a bug   ${c.reset}${c.underline}https://github.com/rsaglobaltech/specgate/issues${c.reset}\n` +
      `\n`
  );
}

function ensureExecutable(scriptPath: string): void {
  if (!fs.existsSync(scriptPath)) {
    error(`Required script not found: ${scriptPath}`);
    process.exit(3);
  }
}

// Every command runs with blocking stdio, so `process.exit()` in it cannot
// truncate output piped to another program (golden_app finding #33).
const BLOCKING_STDIO = path.join(rootDir, "dist", "scripts", "lib", "blocking-stdio.js");
const LIVE_COMMAND = path.join(rootDir, "dist", "scripts", "lib", "live-command.js");

/** The command as it was asked for, without its options: `change validate`. */
function commandWords(): string {
  const args = process.argv.slice(2);
  const end = args.findIndex((a) => a.startsWith("-"));
  return args.slice(0, end < 0 ? 2 : Math.min(end, 2)).join(" ");
}

function runNodeScript(scriptPath: string, args: string[]): void {
  const preload = fs.existsSync(BLOCKING_STDIO) ? ["--require", BLOCKING_STDIO] : [];
  // live-progress REQ-992: for a person at the terminal, or when another
  // specgate shows this one's work; everywhere else nothing is loaded.
  const shows = process.stdout.isTTY || process.env.SPECGATE_LIVE_NOTE;
  if (shows && fs.existsSync(LIVE_COMMAND)) preload.push("--require", LIVE_COMMAND);
  const result = spawnSync(process.execPath, [...preload, scriptPath, ...args], {
    stdio: "inherit",
    env: shows ? { ...process.env, SPECGATE_LIVE_COMMAND: commandWords() } : process.env,
  });

  if (result.error) {
    error(`Failed to execute script: ${result.error.message}`);
    process.exit(1);
  }

  if (result.signal) {
    error(`Process terminated by signal: ${result.signal}`);
    process.exit(1);
  }

  process.exit(typeof result.status === "number" ? result.status : 1);
}

export class CreateSpecDrivenAppCommand implements ICommand {
  public execute(args: string[] = []): void {
    args = args.length ? args : process.argv.slice(2);

    // lean-mcp-help REQ-868, REQ-869: the help an agent asks for, as one JSON
    // document, before any command runs — whatever the help profile.
    if ((args.includes("--help") || args.includes("-h")) && args.includes("--json")) {
      const words = args.filter((a) => !a.startsWith("-"));
      const doc = words.length === 0 ? helpIndexJson(VERSION) : commandHelpJson(args);
      process.stdout.write(`${JSON.stringify(doc, null, 2)}\n`);
      process.exit(doc && "status" in doc && doc.command === null ? 2 : 0);
    }

    // Inside a project, a bare `specgate` answers "where am I, and what next?"
    // — the question people have when they type it — rather than the list of
    // every command (#105). Outside one, the help is the useful answer.
    if (args.length === 0 && findProjectRoot(process.cwd())) {
      process.env.SPECGATE_BARE = "1";
      args = ["status"];
    }

    if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
      usage({ all: args.includes("--all") });
      process.exit(0);
    }

    if (args[0] === "--version" || args[0] === "-v") {
      process.stdout.write(`${VERSION}\n`);
      process.exit(0);
    }

    const command = args[0];

    const row = SURFACE.find((c) => c.name === command);
    if (!row) {
      info(`Unknown command: ${command}`);
      usage();
      process.exit(2);
    }

    // `ci --help`, `pack`, `harness -h`…: a command that groups sub-commands
    // answered "Unknown ci sub-command: --help" and the global usage, so
    // asking what a group does was an error. The answer is the group's own
    // sub-commands, from the same registry the top-level help reads.
    // A row with its own script (`req`, `mcp`) answers for its sub-commands.
    if (row.subcommands && !row.script && (args[1] === "--help" || args[1] === "-h")) {
      groupUsage(row);
      process.exit(0);
    }
    if (row.subcommands && !row.script && args.length === 1) {
      const expected = row.subcommands.map((s) => s.name).join(", ");
      error(`Unknown ${command} sub-command: (none). Expected: ${expected}`);
      groupUsage(row);
      process.exit(2);
    }

    // Three commands need more than a table row. Each is a genuine parsing
    // decision, not a route, which is why it lives here and not in the registry.
    if (command === "init") return dispatchInit(args.slice(1));
    if (command === "validate") return dispatchValidate(args.slice(1));
    if (command === "harness" && args[1] === "prompt") return dispatchHarnessPrompt(args);

    // A command with its own script owns its sub-commands: the dispatcher hands
    // the whole tail over and the script reports an unknown one in its own words.
    if (row.script) {
      const target = resolveScript(row.script);
      ensureExecutable(target);
      runNodeScript(target, args.slice(1));
      return;
    }

    // Otherwise the sub-command is the route, and an unknown one stops here.
    const subName = args[1];
    const sub = (row.subcommands || []).find((s) => s.name === subName);
    if (!sub) {
      const expected = (row.subcommands || []).map((s) => s.name).join(", ");
      error(`Unknown ${command} sub-command: ${subName || "(none)"}. Expected: ${expected}`);
      usage();
      process.exit(2);
    }

    // A row without its own script scripts every sub-command; the surface
    // registry test holds the registry to that.
    const target = resolveScript(sub.script!);
    ensureExecutable(target);
    runNodeScript(target, args.slice(sub.argsFrom === undefined ? 2 : sub.argsFrom));
  }
}

/**
 * `init` is two commands wearing one name: `--from-pack` composes it with
 * `specops add`, which needs its own orchestrator rather than another flag
 * inside init.
 */
function dispatchInit(passThrough: string[]): void {
  // Reject --engine=shell — the Bash engine was removed in this release.
  const engineIdx = passThrough.indexOf("--engine");
  if (
    passThrough.includes("--engine=shell") ||
    (engineIdx !== -1 && passThrough[engineIdx + 1] === "shell")
  ) {
    error(
      "--engine=shell was removed. The CLI is now Node-only. Drop the flag to use the (sole) Node engine."
    );
    process.exit(2);
  }
  const script = passThrough.includes("--from-pack")
    ? resolveScript(["init_from_pack.js"])
    : resolveScript(["init_project.js"]);
  ensureExecutable(script);
  runNodeScript(script, passThrough);
}

/**
 * `validate` is the gate, so a typo in a flag must not read as "nothing to
 * report". It is the one command whose arguments the dispatcher checks.
 */
function dispatchValidate(validateArgs: string[]): void {
  const script = resolveScript(["validate_specs.js"]);
  ensureExecutable(script);

  // `--help` before the positional check. Asking a command what it does must
  // never be a usage error — `specgate validate --help` answered "expects
  // exactly one positional argument", which is the tool refusing to explain
  // itself to someone who is trying to learn it.
  if (validateArgs.includes("--help") || validateArgs.includes("-h")) {
    runNodeScript(script, ["--help"]);
    return;
  }

  // `--delivering` takes a value; it is not a second project directory.
  const deliveringAt = validateArgs.indexOf("--delivering");
  const positional = validateArgs.filter(
    (a, i) => !a.startsWith("-") && !(deliveringAt >= 0 && i === deliveringAt + 1)
  );
  if (positional.length !== 1) {
    error(`'validate' expects exactly one positional argument: <project_dir>`);
    // The one line that answers it, not the whole CLI's help (REQ-178).
    const flags = validateArgs.filter((a) => a.startsWith("-")).join(" ");
    process.stderr.write(
      `  For this folder: specgate validate .${flags ? ` ${flags}` : ""}\n` +
        "  Every option: specgate validate --help\n"
    );
    process.exit(2);
  }
  const VALIDATE_FLAGS = new Set([
    "--strict",
    "--strict-tdd",
    "--strict-scenarios",
    "--strict-requirements",
    "--strict-links",
    "--strict-coverage",
    "--against-lock",
    "--json",
    // Internal: `done --check` and the harness hold the requirement they are
    // delivering to what a delivered row owes. Not in the help on purpose.
    "--delivering",
    // Internal: `check --baseline` records today's findings (REQ-531).
    "--write-baseline",
  ]);
  const unknownFlags = validateArgs.filter((a) => a.startsWith("-") && !VALIDATE_FLAGS.has(a));
  if (unknownFlags.length > 0) {
    error(`Unknown flag(s) for validate: ${unknownFlags.join(", ")}`);
    usage();
    process.exit(2);
  }

  runNodeScript(script, validateArgs);
}

/**
 * `harness prompt <REQ-id>` is a friendly alias for `harness run --dry-run
 * --req <REQ>`: it prints the prompt the agent would receive, with no git, no
 * agent and no gate.
 */
function dispatchHarnessPrompt(args: string[]): void {
  if (args.includes("--help") || args.includes("-h")) {
    process.stdout.write(
      "\n  specgate harness prompt <REQ-id> [--project-dir <path>]\n\n" +
        "  Prints the prompt `harness run` would hand an agent for one requirement,\n" +
        "  and runs nothing.\n\n"
    );
    process.exit(0);
  }
  const reqId = args[2];
  if (!reqId || !/^REQ-\d+$/.test(reqId)) {
    error("`harness prompt` expects a REQ-id, e.g. `specgate harness prompt REQ-001`.");
    usage();
    process.exit(2);
  }
  const script = resolveScript(["harness", "run.js"]);
  ensureExecutable(script);
  runNodeScript(script, ["--dry-run", "--req", reqId, ...args.slice(3)]);
}

/**
 * Run when this module *is* the entry point, or when the published `bin/` shim
 * required it.
 *
 * The shim is two lines — `require("../dist/bin/specgate.js")` — so
 * `require.main` is the shim and not this module, and the check has to
 * recognise it by name.
 *
 * Compare on the basename. An earlier form asked
 * `filename.endsWith("bin/specgate.js")`, and on Windows
 * `filename` is `bin\specgate.js`, so it never matched: the CLI
 * loaded, dispatched nothing, and exited 0 with no output on either stream.
 * Every test that spawns the CLI failed — 437 of them — and none of the
 * messages said why, because there was no message.
 *
 * It survived because this branch had never been through CI, and the two
 * platforms it was developed on both use `/`.
 */
const isEntryPoint =
  require.main === module ||
  (require.main
    ? ["specgate.js", "specgate.js"].includes(path.basename(require.main.filename))
    : false);

if (isEntryPoint) {
  new CreateSpecDrivenAppCommand().execute();
}

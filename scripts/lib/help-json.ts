/**
 * `specgate <command> [<sub-command>] --help --json` and `specgate --help --json`
 * (lean-mcp-help REQ-868, REQ-869, #589): the help an agent asks for when it
 * needs it, instead of a workflow preloaded into its context.
 *
 * Nothing here is declared twice. The flags come from the command's own human
 * help — the same text the public contract freezes (`flag:` items of
 * contract/surface.json, read by `flagsOf`) — so the two cannot disagree; the
 * JSON contract and the MCP tool from the surface registry; the answer's
 * fields from the contract file; the codes from the command's compiled code.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { SURFACE, mcpTools } from "./surface";
import type { Command, Subcommand } from "./surface";

/** The flags a command's `--help` lists. The contract snapshot reads them the same way. */
export function flagsOf(help: string): string[] {
  const flags = new Set<string>();
  for (const m of help.matchAll(/(?:^|[\s[(|,`])(--[a-z][a-z0-9-]*)/g)) flags.add(m[1]);
  flags.delete("--help");
  return [...flags];
}

export interface FlagDoc {
  name: string;
  /** What it takes — `<path>`, `<REQ>`… — or null for a switch. */
  argument: string | null;
  /** The rest of the line that best describes it; empty when the help says nothing. */
  description: string;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Each flag of `flagsOf(help)`, with its argument and description. A flag can
 * appear on a usage line and again on its own line in an OPTIONS block; the
 * line where it is first on the line (after indentation) describes it.
 */
export function flagDetails(help: string): FlagDoc[] {
  const lines = help.split("\n");
  return flagsOf(help).map((name) => {
    const at = new RegExp(
      `(?:^|[\\s[(|,\`])${escape(name)}(?![a-z0-9-])(?:[ =](<[^>]+>|\\[[^\\]]+\\]|[A-Z][A-Z_]+\\b))?`
    );
    let best: { line: string; m: RegExpExecArray; own: boolean } | null = null;
    for (const line of lines) {
      const m = at.exec(line);
      if (!m) continue;
      const own = /^\s*(?:-[a-z], )?--/.test(line) && line.trimStart().indexOf(name) <= 4;
      if (own) {
        best = { line, m, own };
        break;
      }
      if (!best) best = { line, m, own };
    }
    if (!best) return { name, argument: null, description: "" };
    const { line, m, own } = best;
    // A flag the help only mentions in passing is described by the line that
    // mentions it; one on a usage line, by nothing more than its name.
    const usage = /^\s*(?:specgate|\$)\s/.test(line);
    const rest = own
      ? line
          .slice(m.index + m[0].length)
          .replace(/^[\]\s)`|,]*/, "")
          .trim()
      : line.trim();
    return {
      name,
      argument: m[1] || null,
      description: usage ? "" : rest,
    };
  });
}

/** Repository or package root: where package.json, bin/ and contract/ are. */
function rootDir(): string {
  let dir = __dirname;
  for (let i = 0; i < 8; i++) {
    if (fs.existsSync(path.join(dir, "package.json")) && fs.existsSync(path.join(dir, "bin"))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(__dirname, "..", "..", "..");
}

/** The `json:<command> <path>` items the published contract records for one command. */
export function jsonFieldsOf(command: string, root = rootDir()): string[] {
  const file = path.join(root, "contract", "surface.json");
  let items: string[] = [];
  try {
    items = (JSON.parse(fs.readFileSync(file, "utf8")) as { items: string[] }).items;
  } catch {
    return [];
  }
  const prefix = `json:${command} `;
  return items.filter((i) => i.startsWith(prefix)).map((i) => i.slice(prefix.length));
}

/**
 * The diagnostic codes a compiled script can report: its own and those of the
 * modules it requires, transitively, leaving out `scripts/lib/` — shared by
 * every command, so its codes would be every command's. Matches the source
 * forms the contract reads (`error("code"`, `diagnostic(x, "code"`) in their
 * compiled shape, `(0, x.error)("code"`.
 */
export function diagnosticsOf(script: string): string[] {
  const seen = new Set<string>();
  const codes = new Set<string>();
  const stack = [script];
  while (stack.length > 0) {
    const file = stack.pop()!;
    if (seen.has(file) || !fs.existsSync(file)) continue;
    seen.add(file);
    const src = fs.readFileSync(file, "utf8");
    for (const m of src.matchAll(/\b(?:error|warning|info|fail)\)?\(\s*"([a-z][a-z0-9_]*)"/g)) {
      codes.add(m[1]);
    }
    for (const m of src.matchAll(/\bdiagnostic\)?\(\s*[^,()]+,\s*"([a-z][a-z0-9_]*)"/g)) {
      codes.add(m[1]);
    }
    for (const m of src.matchAll(/require\("(\.{1,2}\/[^"]+)"\)/g)) {
      let p = path.resolve(path.dirname(file), m[1]);
      if (!p.endsWith(".js")) p = fs.existsSync(`${p}.js`) ? `${p}.js` : path.join(p, "index.js");
      if (!/[\\/]scripts[\\/]lib[\\/]/.test(p)) stack.push(p);
    }
  }
  return [...codes].sort();
}

/** The script that runs a command, as the dispatcher picks it. */
function scriptOf(row: Command, sub: Subcommand | undefined, root: string): string | null {
  const segments =
    row.name === "init"
      ? ["init_project.js"]
      : row.name === "validate"
        ? ["validate_specs.js"]
        : (sub && sub.script) || row.script;
  return segments ? path.join(root, "dist", "scripts", ...segments) : null;
}

/** The tool that fronts `command` (`status`, `change new`), or null. */
function toolFor(command: string): string | null {
  for (const [tool, cmd] of Object.entries(mcpTools())) if (cmd === command) return tool;
  return null;
}

function summaryOf(row: Command | Subcommand, parent?: Command): string {
  const own =
    (row.help && row.help.summary) || ("coreHelp" in row && row.coreHelp && row.coreHelp.summary);
  return own || (parent && parent.help && parent.help.summary) || "";
}

/** The command's human help, as a person would read it, without colour. */
function humanHelp(argv: string[], root: string): string {
  const r = spawnSync(
    process.execPath,
    [path.join(root, "bin", "specgate.js"), ...argv, "--help"],
    {
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
      maxBuffer: 16 * 1024 * 1024,
    }
  );
  return `${r.stdout || ""}${r.stderr || ""}`;
}

export interface CommandHelp {
  command: string;
  summary: string;
  usage: string;
  subcommands: Array<{ name: string; summary: string }>;
  flags: FlagDoc[];
  json: { key: string; gate: boolean; args: string | null; flag: string } | null;
  jsonFields: string[];
  mcp: string | null;
  diagnostics: string[];
}

export interface HelpError {
  command: null;
  status: Array<{ level: "error"; code: string; message: string; fix: string }>;
}

/** `specgate <argv…> --help --json`, or an error for a name that is no command. */
export function commandHelpJson(argv: string[]): CommandHelp | HelpError {
  const root = rootDir();
  const words = argv.filter((a) => !a.startsWith("-"));
  const row = SURFACE.find((c) => c.name === words[0]);
  if (!row) {
    return {
      command: null,
      status: [
        {
          level: "error",
          code: "unknown_command",
          message: `Unknown command: ${words[0] || "(none)"}`,
          fix: "specgate --help --json lists every command.",
        },
      ],
    };
  }
  const sub = (row.subcommands || []).find((s) => s.name === words[1]);
  const command = sub ? `${row.name} ${sub.name}` : row.name;
  const help = humanHelp(sub ? [row.name, sub.name] : [row.name], root);
  const usageLine = help
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.startsWith(`specgate ${row.name}`));
  const contract = (sub ? sub.json : row.json) || null;
  const script = scriptOf(row, sub, root);
  return {
    command,
    summary: sub ? summaryOf(sub, row) : summaryOf(row),
    usage: usageLine || `specgate ${command} [options]`,
    subcommands: sub
      ? []
      : (row.subcommands || []).map((s) => ({ name: s.name, summary: summaryOf(s) })),
    flags: flagDetails(help),
    json: contract
      ? {
          key: contract.key,
          gate: Boolean(contract.gate),
          args: contract.args || null,
          flag: contract.flag || "--json",
        }
      : null,
    jsonFields: jsonFieldsOf(command, root),
    mcp: toolFor(command),
    diagnostics: script ? diagnosticsOf(script) : [],
  };
}

/** `specgate --help --json`: every command, whatever the help profile. */
export function helpIndexJson(version: string) {
  return {
    version,
    usage: "specgate <command> [<sub-command>] --help --json for one command",
    commands: SURFACE.map((row) => ({
      name: row.name,
      summary: summaryOf(row),
      subcommands: (row.subcommands || []).map((s) => ({
        name: s.name,
        summary: summaryOf(s),
        mcp: toolFor(`${row.name} ${s.name}`),
        json: Boolean(s.json),
      })),
      mcp: row.subcommands ? null : toolFor(row.name),
      json: Boolean(row.json),
    })),
  };
}

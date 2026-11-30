import * as os from "node:os";
import * as path from "node:path";

/** Codex's own configuration file: `$CODEX_HOME/config.toml`, else `~/.codex/config.toml`. */
export function codexConfigFile(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(env.CODEX_HOME || path.join(os.homedir(), ".codex"), "config.toml");
}

/** What jetbrains-agents REQ-828 sets for the specgate server, so `codex exec` calls its tools. */
export const CODEX_UNATTENDED: ReadonlyArray<[string, string]> = [
  // `codex exec` has nobody to approve a tool call: without this it falls back to the shell.
  ["default_tools_approval_mode", '"approve"'],
  // `npx -y` fetches the package the first time; Codex's default start-up wait is shorter.
  ["startup_timeout_sec", "60"],
];

/**
 * `config.toml` with the keys set inside `[mcp_servers.<server>]` only: a key
 * already there is replaced, every other line kept as it was. `found` is false,
 * and the text unchanged, when the section is not in the file.
 */
export function withServerKeys(
  toml: string,
  server: string,
  keys: ReadonlyArray<[string, string]>
): { toml: string; found: boolean } {
  const eol = toml.includes("\r\n") ? "\r\n" : "\n";
  const lines = toml.split(/\r?\n/);
  const header = new RegExp(
    `^\\s*\\[mcp_servers\\.${server.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\]\\s*$`
  );
  const start = lines.findIndex((l) => header.test(l));
  if (start < 0) return { toml, found: false };
  let end = lines.findIndex((l, i) => i > start && /^\s*\[/.test(l));
  if (end < 0) end = lines.length;
  const names = new Set(keys.map(([k]) => k));
  const body = lines
    .slice(start + 1, end)
    .filter((l) => !names.has((/^\s*([A-Za-z0-9_-]+)\s*=/.exec(l) || [])[1] || ""));
  // Keep the blank lines that close the section after the keys, where they were.
  let last = body.length;
  while (last > 0 && body[last - 1].trim() === "") last--;
  const section = [
    ...body.slice(0, last),
    ...keys.map(([k, v]) => `${k} = ${v}`),
    ...body.slice(last),
  ];
  const out = [...lines.slice(0, start + 1), ...section, ...lines.slice(end)];
  return { toml: out.join(eol), found: true };
}

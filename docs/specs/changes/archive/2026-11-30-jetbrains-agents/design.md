# Design: jetbrains-agents

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`scripts/cli/commands/mcp/McpInstallCommand.ts` gains the clients `jetbrains`
and `claude-code`, beside `claude`, `cursor`, `opencode` and `codex`. Nothing
else changes.

## Mechanisms

- AC-1 — Air reads `~/.jetbrains/mcp/mcp.json` in the common `mcpServers`
  format, on macOS, Linux and Windows alike (JetBrains Air help, "Extend agent
  capabilities", 2026-11-17). The command reads the file when it exists, adds
  `mcpServers.specgate` with the same serve command the other clients get
  (`npx -y @rsaglobaltech/specgate@latest mcp serve`), keeps every other key,
  and writes it back; an unreadable file is refused with `invalid_config`, as
  for the other clients, and left as it was.
- AC-2 — the human output says the file is the Developer's own, shared by every
  project, and that it applies from the next agent session; the JSON output
  carries `global: true`, as `codex` does.
- AC-3 — the AI Assistant keeps its servers as an IDE setting (Settings | Tools
  | AI Assistant | Model Context Protocol), with no file to write: the command
  prints the entry to paste there, and `--json` carries it as `aiAssistant`.

- AC-4 — `--client claude-code` writes the project's `.mcp.json`, the file
  Claude Code reads for a project (project scope), keeping every other key;
  Claude Code asks once whether to trust a project's servers, and the command
  says so. Codex and OpenCode already have `--client codex` and
  `--client opencode` (REQ-713).

- AC-5 — `codex mcp add` has no option for a tool's approval or a server's
  start-up time, and `-c` only overrides one run. After it, the command edits
  Codex's `config.toml` (`$CODEX_HOME`, else `~/.codex`): inside the
  `[mcp_servers.specgate]` section only, it sets `default_tools_approval_mode =
  "approve"` and `startup_timeout_sec = 60` (npx takes a while the first time),
  replacing either line when present and keeping every other line. A file or a
  section it cannot find is reported, not invented.

## Channels

None: one file on disk, and standard output.

## Decisions

- The user's file, not the project's `.mcp.json`: Air reads a project's
  `.mcp.json` only for its cloud tasks, and a project file would put one
  person's server into everyone's repository.
- No plugin API registers an MCP server in the IDE (JetBrains Platform forum,
  2026-05); the Specgate plugin calls this command instead of writing the file
  itself, so the CLI stays the only owner of what Specgate writes.

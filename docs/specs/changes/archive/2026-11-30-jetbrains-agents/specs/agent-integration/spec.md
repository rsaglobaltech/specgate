# Delta — agent-integration

## ADDED Requirements

### Requirement: REQ-826 — Specgate's MCP server for JetBrains agents

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

The system SHALL, on `specgate mcp install --client jetbrains`, add the server under `mcpServers.specgate` of `~/.jetbrains/mcp/mcp.json`, the file JetBrains Air reads, keeping the servers already there; say that the file is the Developer's own, shared by every project; and print the entry to paste into the AI Assistant's MCP settings, which keep no file.

> JetBrains Air help, "Extend agent capabilities" (2026-11-17): `~/.jetbrains/mcp/mcp.json`, in the common `mcpServers` format.

#### Scenario: SCN-826a — Air's servers kept

- GIVEN a `~/.jetbrains/mcp/mcp.json` with a `youtrack` server
- WHEN the Developer runs `specgate mcp install --client jetbrains`
- THEN the file has `mcpServers.specgate` running `mcp serve`, and still its `youtrack` server

#### Scenario: SCN-826b — The AI Assistant's entry shown

- GIVEN no `~/.jetbrains` folder
- WHEN the Developer runs `specgate mcp install --client jetbrains --json`
- THEN the answer has `global: true` and an `aiAssistant` entry with `mcpServers.specgate`, and the file was created

### Requirement: REQ-827 — Specgate's MCP server for Claude Code

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

The system SHALL, on `specgate mcp install --client claude-code`, add the server under `mcpServers.specgate` of the project's `.mcp.json`, the file Claude Code reads for a project, keeping its other servers; and say that Claude Code asks once whether to trust the project's servers. `--client claude` keeps configuring Claude Desktop.

#### Scenario: SCN-827a — The project's servers kept

- GIVEN a project whose `.mcp.json` has a `github` server
- WHEN the Developer runs `specgate mcp install --client claude-code` in it
- THEN `.mcp.json` has `mcpServers.specgate` running `mcp serve`, and still its `github` server

### Requirement: REQ-828 — Codex runs Specgate's tools unattended

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

The system SHALL, on `specgate mcp install --client codex`, after `codex mcp add specgate`, set `default_tools_approval_mode = "approve"` and `startup_timeout_sec = 60` under `[mcp_servers.specgate]` in Codex's `config.toml` (in `CODEX_HOME`, else `~/.codex`), keeping every other line, so that `codex exec`, which has nobody to approve a tool, calls them; and say that it did.

> Measured on 2026-11-29 with Codex 0.154: without them `codex exec` answered from the shell and called no Specgate tool; with them it called `specgate_status`.

#### Scenario: SCN-828a — Approved and given time

- GIVEN a fake codex whose `mcp add` writes the `[mcp_servers.specgate]` section, and a `config.toml` with a `model` line and another server
- WHEN the Developer runs `specgate mcp install --client codex`
- THEN the section has `default_tools_approval_mode = "approve"` and `startup_timeout_sec = 60`, and the `model` line and the other server are unchanged


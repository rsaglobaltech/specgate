# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-865 — `tools/list` lists the core and the meta tools within 4 KB; `SPECGATE_MCP_TOOLS=all` lists everything (SCN-865a, SCN-865b, SCN-865c)
- [x] 2.2 REQ-866 — `specgate_describe` (SCN-866a, SCN-866b, SCN-866c)
- [x] 2.3 REQ-867 — `specgate_call`, under the same guards (SCN-867a, SCN-867b, SCN-867c)
- [x] 2.4 REQ-868 — `specgate <command> --help --json`, and the contract test over every command (SCN-868a, SCN-868b, SCN-868c, SCN-868d)
- [x] 2.5 REQ-869 — `specgate --help --json` (SCN-869a)

## 3. Documentation

- [x] 3.1 REQ-865 — docs/mcp.md and docs/es/mcp.md, CHANGELOG
- [x] 3.2 REQ-868 — `--help --json` in docs/commands.md and docs/es/commands.md

# Delta — agent-integration

## ADDED Requirements

### Requirement: REQ-865 — The MCP server lists a few tools, within 4 KB

The system SHALL answer `tools/list` of its MCP server with `specgate_status`, `specgate_change_instructions`, `specgate_check`, `mark_requirement_done`, `read_spec`, `specgate_describe` and `specgate_call` only, in at most 4,096 bytes of JSON; SHALL, when `SPECGATE_MCP_TOOLS` is `all`, list every tool it has, `specgate_describe` and `specgate_call` included; and SHALL keep every tool it had callable by its own name through `tools/call`, listed or not.

> Measured on 2026-12-10: `tools/list` listed 67 tools in 17,236 bytes, loaded before the person's first message, and the compatibility runs recorded mcpCalls = 0.

#### Scenario: SCN-865a — The list is short

- GIVEN the MCP server with no `SPECGATE_MCP_TOOLS`
- WHEN a client sends `tools/list`
- THEN it lists `specgate_status`, `specgate_change_instructions`, `specgate_check`, `mark_requirement_done`, `read_spec`, `specgate_describe` and `specgate_call`, and the answer's JSON is at most 4,096 bytes

#### Scenario: SCN-865b — A tool left off the list still answers by its name

- GIVEN the MCP server with no `SPECGATE_MCP_TOOLS`
- WHEN a client calls `specgate_new`, which is not listed, by its name
- THEN the server runs it, and it is refused as before while no change is open and contract edits are not allowed

#### Scenario: SCN-865c — A client that wants every tool

- GIVEN the MCP server with `SPECGATE_MCP_TOOLS=all`
- WHEN a client sends `tools/list`
- THEN it lists every tool the server has, `specgate_describe` and `specgate_call` included

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-865.feature actor=Developer kind=functional -->

### Requirement: REQ-866 — `specgate_describe` tells the agent what else there is

The system SHALL offer the MCP tool `specgate_describe`, which, with no argument, answers every tool's name, a one-line summary and whether `tools/list` lists it; with `name`, that tool's description, input schema and the CLI command it runs; and, for a name no tool has, an error that names `specgate_describe` as the way to the list.

#### Scenario: SCN-866a — Every tool, one line each

- GIVEN the MCP server
- WHEN a client calls `specgate_describe` with no argument
- THEN the answer has one entry per tool the server has, each with its name, a summary of one line and `listed`

#### Scenario: SCN-866b — One tool, in full

- GIVEN the MCP server
- WHEN a client calls `specgate_describe` with `name: "specgate_new"`
- THEN the answer has its description, an input schema whose `required` names `projectDir` and `title`, and the command `new`

#### Scenario: SCN-866c — A name no tool has

- GIVEN the MCP server
- WHEN a client calls `specgate_describe` with `name: "specgate_nope"`
- THEN the call is an error that says no tool has that name and names `specgate_describe`

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-866.feature actor=Developer kind=functional -->

### Requirement: REQ-867 — `specgate_call` runs any tool, under the same guards

The system SHALL offer the MCP tool `specgate_call`, which takes a tool's `name` and its `arguments` and answers exactly what calling that tool by its name answers — refused where that call is refused, the guard against editing the specification without an open change or `mcpAllowContractEdits` included —; SHALL refuse `specgate_call` and `specgate_describe` as its `name`, and a name no tool has; and, when `SPECGATE_MCP_LOG` names a file, SHALL record the tool it ran and that it ran through `specgate_call`.

#### Scenario: SCN-867a — The same answer as the direct call

- GIVEN a project, and the MCP server
- WHEN a client calls `specgate_call` with `name: "read_spec"` and the project as `projectDir`
- THEN the answer is the one a direct call of `read_spec` with the same arguments gives

#### Scenario: SCN-867b — The guard holds through it

- GIVEN a project with no open change and contract edits not allowed
- WHEN a client calls `specgate_call` with `name: "specgate_new"`
- THEN the call is refused with the same reason a direct call of `specgate_new` gives, naming `mcpAllowContractEdits`

#### Scenario: SCN-867c — Not itself, not a name no tool has

- GIVEN the MCP server
- WHEN a client calls `specgate_call` with `name: "specgate_call"`, and then with `name: "specgate_nope"`
- THEN both calls are errors, and nothing runs

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-867.feature actor=Developer kind=functional -->

### Requirement: REQ-868 — `specgate <command> --help --json` describes the command as one JSON document

The system SHALL answer `specgate <command> [<sub-command>] --help --json` with one JSON document: `command`, `summary`, `usage`, `subcommands` (each with its name and summary), `flags` (each with its name, its argument when it takes one, and its description), `json` (the key, whether it is a gate, its arguments and flag, or null), `jsonFields` (the `json:` items `contract/surface.json` records for the command, as path and type), `mcp` (the tool that fronts it, or null) and `diagnostics` (the codes the command's own code can report); the flags SHALL be read from the command's own human help, so that for every command and sub-command there is they are the flags that help lists; and a name that is no command SHALL be an error with exit 2.

#### Scenario: SCN-868a — One command, as JSON

- GIVEN the CLI
- WHEN an agent runs `specgate status --help --json`
- THEN stdout is one JSON document with `command` `status`, its summary, `json.key` `status`, `jsonFields` including `next.argv:array`, `mcp` `specgate_status`, `--project-dir` among its flags, and `diagnostics` as a list

#### Scenario: SCN-868b — A sub-command, with its argument

- GIVEN the CLI
- WHEN an agent runs `specgate change new --help --json`
- THEN `command` is `change new`, `mcp` is `specgate_change_new`, and the flag `--capability` has its argument

#### Scenario: SCN-868c — Every command's flags are its help's flags

- GIVEN every command and sub-command the CLI has
- WHEN a test runs each with `--help --json` and with `--help`
- THEN each answer is JSON, and its flags are exactly the flags the human help lists

#### Scenario: SCN-868d — A name that is no command

- GIVEN the CLI
- WHEN an agent runs `specgate nope --help --json`
- THEN it exits 2 and stdout is a JSON document whose diagnostic names `nope`

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-868.feature actor=Developer kind=functional -->

### Requirement: REQ-869 — `specgate --help --json` lists the commands

The system SHALL answer `specgate --help --json` with one JSON document: the version, and every command there is with its summary, its sub-commands, the MCP tool that fronts it and whether it speaks the JSON contract, and how to ask for one command (`specgate <command> --help --json`), whatever the help profile.

#### Scenario: SCN-869a — Every command, as JSON

- GIVEN the CLI
- WHEN an agent runs `specgate --help --json`
- THEN stdout is one JSON document with the CLI's version and one entry per command of the surface, `change` with its sub-command `new`

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-869.feature actor=Developer kind=functional -->

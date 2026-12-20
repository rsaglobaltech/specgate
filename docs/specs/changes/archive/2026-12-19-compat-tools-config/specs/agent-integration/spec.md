# Delta — agent-integration

## MODIFIED Requirements

### Requirement: REQ-732 — The exam before a release

The system SHALL, on `specgate compat check-release`, pass only when the exam's runs hold, for this version of Specgate, valid runs of every required tool (REQ-969) at L0 on `deliver`, every one passed; otherwise exit non-zero naming each required tool that has no valid run of this version and each required cell that is not green. For each optional tool it SHALL report, as a note that never changes the exit code, the latest version of Specgate with valid runs of it at L0 on `deliver` and whether they all passed, or that it was never examined; `--json` carries the same notes.

> Found on 2026-11-24: an MCP server no client could talk to and a plugin OpenCode refused had been published, because nothing ran them against the real tools.
>
> Amended by compat-tools-config: the three tools were fixed, so a tool nobody could run failed every release (#612).

#### Scenario: SCN-732a — No run of this version

- GIVEN no `.specgate/compat.yaml`, and runs recorded by an earlier version of Specgate only
- WHEN the Developer runs `specgate compat check-release`
- THEN it exits non-zero naming claude, codex and opencode as not examined with this version

#### Scenario: SCN-732b — Examined and green

- GIVEN no `.specgate/compat.yaml`, and valid runs of the three tools at L0 on deliver with this version, all passed
- WHEN the Developer runs `specgate compat check-release`
- THEN it exits zero

#### Scenario: SCN-732c — An optional tool does not hold the release back

- GIVEN `.specgate/compat.yaml` with `required: [claude, codex]` and `optional: [opencode]`, green runs of claude and codex with this version, and OpenCode's latest runs recorded by version 0.0.1
- WHEN the Developer runs `specgate compat check-release`
- THEN it exits zero, names claude and codex as examined, and notes that opencode was last examined with 0.0.1

#### Scenario: SCN-732d — A required tool still does

- GIVEN the same file, and runs of this version for claude only
- WHEN the Developer runs `specgate compat check-release`
- THEN it exits non-zero naming codex as not examined, and no error names opencode

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-732.feature actor=Developer kind=functional -->

## ADDED Requirements

### Requirement: REQ-969 — The tools a release must be examined with are configured

The system SHALL read from `.specgate/compat.yaml` the tools a release must be examined with, `required:`, and those it may be, `optional:`, each a list of the exam's tools; with no file, every tool of the exam is required. `specgate compat run` without `--tool` SHALL run the required tools only, and `--tool` SHALL run any tool of the exam, whatever the file says. A file that cannot be read, has no `required:` or an empty one, has any other key, or names an unknown tool or the same tool twice SHALL be refused by `compat run` and `compat check-release` with `compat_config_invalid`, naming what is wrong and the fix, with no tool run and no release passed.

#### Scenario: SCN-969a — An exam with no tool named

- GIVEN `.specgate/compat.yaml` with `required: [codex]` and `optional: [claude, opencode]`, and a fake codex and a fake claude
- WHEN the Developer runs `specgate compat run --level L0 --runs 1`
- THEN runs.jsonl has a line for codex and none for another tool

#### Scenario: SCN-969b — An optional tool, named

- GIVEN the same file
- WHEN the Developer runs `specgate compat run --tool claude --level L0 --runs 1`
- THEN runs.jsonl has a line for claude

#### Scenario: SCN-969c — A name that is not a tool

- GIVEN `.specgate/compat.yaml` with `required: [claude, codexx]`
- WHEN the Developer runs `specgate compat check-release`
- THEN it exits non-zero with `compat_config_invalid`, naming codexx and the tools there are

#### Scenario: SCN-969d — Nothing required

- GIVEN `.specgate/compat.yaml` with `required: []`
- WHEN the Developer runs `specgate compat check-release`
- THEN it exits non-zero with `compat_config_invalid`, and does not say the release was examined

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-969.feature actor=Developer kind=functional -->

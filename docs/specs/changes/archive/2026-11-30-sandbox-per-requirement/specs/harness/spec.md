# Delta — harness

## ADDED Requirements

### Requirement: REQ-829 — A sandbox of its own for each requirement

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

The system SHALL, when harness.config.yaml sets `sandbox.scope: requirement` with `engine: sbx`, run each requirement's agent sessions in a Docker sandbox made for that requirement alone, named `sg-<change>-<requirement>`, with its `setup` run once in it. When the requirement ends, passed or failed, the system SHALL remove that sandbox, the network rules it added for it, its folder and its record. It SHALL keep them when the run was interrupted or `--keep-worktrees` was given, and SHALL make the sandbox again on `--resume` when sbx no longer has it. `scope: module`, the default, keeps one sandbox per module (REQ-698).

> Measured on 2026-11-30 with sbx 0.54: removing a sandbox takes under a second.

#### Scenario: SCN-829a — Two requirements, two sandboxes, none left

- GIVEN `sandbox: { engine: sbx, kit: opencode, scope: requirement, setup: "touch .installed" }`, and REQ-006 and REQ-007 of ausleihe in change draft-ausleihe pending
- WHEN the Developer runs `specgate harness run --req REQ-006 --req REQ-007`
- THEN `sg-draft-ausleihe-req-006` and `sg-draft-ausleihe-req-007` were created, `touch .installed` ran once in each, each agent ran in its own sandbox, and after the run sbx has neither, their rules are gone and `.harness/sandboxes.json` records none

#### Scenario: SCN-829b — Kept for the worktree kept

- GIVEN the same configuration
- WHEN the Developer runs `specgate harness run --req REQ-006 --keep-worktrees`
- THEN `sg-draft-ausleihe-req-006` is still in sbx and still recorded

### Requirement: REQ-830 — Sandboxes made from a template

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

The system SHALL, when harness.config.yaml sets `sandbox.template` with `engine: sbx`, make each sandbox from that image with `sbx create -t <template> --pull never`, so that a template saved on the machine is used as it is and none is fetched, and SHALL record the template with the sandbox.

> Measured on 2026-11-30: from a template, 3 to 4 s; from the kit, cold, 39 to 43 s, plus 12 to 14 s to install Node.

#### Scenario: SCN-830a — Made from the saved template

- GIVEN `sandbox: { engine: sbx, kit: opencode, template: "specgate-kit:1" }`, and REQ-006 pending
- WHEN the Developer runs `specgate harness run --req REQ-006`
- THEN sbx was asked to create `sg-draft-ausleihe-ausleihe` with `-t specgate-kit:1 --pull never` and the kit opencode, and the record names the template

### Requirement: REQ-831 — The doctor checks each agent's credential for the sandboxes

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

The system SHALL, when harness.config.yaml sets `engine: sbx`, have `specgate harness doctor` name the credential each agent's provider needs inside a sandbox, and whether sbx holds it for every sandbox (`sbx secret ls`, scope global). Claude needs `anthropic`. Codex needs `openai`. OpenCode needs the provider of its `-m provider/model`, and with the `opencode` provider or no model, a custom secret for `opencode.ai`. The system SHALL report an agent whose credential sbx lacks as failed, with the command that stores it. `harness run` SHALL refuse to start for it, as for an agent that does not answer (REQ-691). An agent whose provider it cannot tell is not checked.

> Measured on 2026-11-30: without a stored credential, Codex in a sandbox answered 401 and Claude "Not logged in".

#### Scenario: SCN-831a — Codex ready, Claude without its credential

- GIVEN `sandbox: { engine: sbx, kit: shell }`, a profile whose agent is `codex exec …` and a default agent `claude -p …`, and sbx holding only the global service secret `openai`
- WHEN the Developer runs `specgate harness doctor --no-probe --json`
- THEN the codex agent shows the credential `openai` held, and the claude agent shows `anthropic` missing and failed, with the fix `sbx secret set anthropic`

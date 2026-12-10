# Delta — agent-integration

## ADDED Requirements

### Requirement: REQ-850 — The exam through the harness

The system SHALL offer the exam level `H`, at which the task's requirement reaches the agent only through `specgate harness run`, one requirement with the harness's own prompt, attempts and retries and the result merged into the copy; SHALL judge a run at `H` by its task's verdicts like any other level; SHALL record on the run its number of attempts, the size in characters of its first prompt, and the tokens and cost summed over every attempt from the tool's sessions; SHALL treat a run whose tool never worked as invalid; and SHALL not run `H` for a task that names no requirement.

> Measured on 2026-12-08: the exam had never run the harness. The prompt that release 1.10 changes (#584–#588) reached no measured model, and 12 recorded runs, all at L0, held no attempt count or prompt size.

#### Scenario: SCN-850a — The requirement through the harness

- GIVEN the task `deliver`, whose requirement is REQ-002, and a run of claude at level H
- WHEN the run starts
- THEN the agent is started by `specgate harness run` for REQ-002 with the harness's prompt, not with the task's prompt, and the copy has AGENTS.md and no skills, server or plugin

#### Scenario: SCN-850b — Attempts, prompt size and usage recorded

- GIVEN a run at level H whose agent fails the gate once and passes on the second attempt
- WHEN the run is judged
- THEN it passes, and its line says 2 attempts, the first prompt's size in characters, and tokens summed over both sessions

#### Scenario: SCN-850c — A task without a requirement is skipped at H

- GIVEN the task `unrequested`, which names no requirement
- WHEN the exam runs at level H
- THEN no agent starts for it and the report shows the level does not apply

#### Scenario: SCN-850d — The tool never worked

- GIVEN a run at level H whose tool answers every attempt with a provider error and makes no call
- WHEN the run is judged
- THEN the run is invalid with the provider's words, and is in no cell

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-850.feature actor=Developer kind=functional -->

### Requirement: REQ-851 — The harness level in the report

The system SHALL show in the exam's report, for each cell at level `H`, beside the verdict, the median number of attempts and the median size of the first prompt over its valid runs, so that two Specgate versions or two models are compared on the same task.

#### Scenario: SCN-851a — Attempts and prompt size beside the verdict

- GIVEN three valid runs of claude sonnet at level H on `deliver`, all passed, with 1, 1 and 2 attempts and first prompts of 5400, 5600 and 5500 characters
- WHEN the report is made
- THEN the cell reads green 3/3 with its median time, `attempts 1` and `prompt 5500 chars`

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-851.feature actor=Developer kind=functional -->

# Delta — harness

## ADDED Requirements

### Requirement: REQ-972 — Resuming a branch with nothing left to resume

The system SHALL, with `--resume`, recreate from the current base a requirement's branch whose work is all merged, as it does without it; SHALL keep resuming a branch with work not merged, or with no commit of its own; and when the attempts are already spent SHALL start no agent, leave the branch as it is, and say so with how to go on: a higher `--max-attempts`, or `--force`.

> A resumed merged branch lacked the base's newer commits, or ended as "0 attempts" with no reason (#645).

#### Scenario: SCN-972a — The branch is already merged

- GIVEN harness/REQ-000 ended at attempt 3 of 3, is merged into the base, and the base has a newer commit
- WHEN a tool runs `specgate harness run --req REQ-000 --resume`
- THEN the branch is recreated and the agent starts at attempt 1 with the newer commit

#### Scenario: SCN-972b — The attempts are spent

- GIVEN harness/REQ-000 ended at attempt 3 of 3 and is not merged
- WHEN a tool runs `specgate harness run --req REQ-000 --resume --max-attempts 3`
- THEN no agent starts, the branch does not move, and the result names `--max-attempts 4` and `--force`

#### Scenario: SCN-972c — An attempt is left

- GIVEN harness/REQ-000 ended at attempt 2 and is not merged
- WHEN a tool runs `specgate harness run --req REQ-000 --resume --max-attempts 3`
- THEN the agent starts at attempt 3 on that branch

<!-- specgate:trace status=Implemented feature=features/harness/REQ-972.feature actor=Agent kind=functional -->

### Requirement: REQ-973 — The CI file of every provider is protected

The system SHALL protect by default, as it does the agent's instructions, each CI file `specgate ci init` can write — GitHub's, GitLab's, Azure's and Jenkins's — so that editing or creating one fails the attempt with `agent_touched_protected_path`; and SHALL take those paths from the list `ci init` writes to.

> Only `.github/**` was protected, so in a GitLab project an agent could edit the pipeline that judges it (#646).

#### Scenario: SCN-973a — Every provider

- GIVEN the files `ci init` writes for each provider
- WHEN an attempt edits or creates any of them
- THEN it is a violation naming that file

#### Scenario: SCN-973b — A new pipeline in a GitLab project

- GIVEN a project with the default protected paths and an agent that creates `.gitlab-ci.yml`
- WHEN a tool runs `specgate harness run --req REQ-000`
- THEN the attempt fails with `agent_touched_protected_path` naming `.gitlab-ci.yml`

<!-- specgate:trace status=Implemented feature=features/harness/REQ-973.feature actor=Agent kind=functional -->

### Requirement: REQ-974 — Protecting more paths without losing the defaults

The system SHALL add the paths of `protected_paths_extra` to the protected ones, the defaults or the project's `protected_paths`, which SHALL still replace the defaults; and `specgate harness doctor` SHALL report, as the warning `protected_paths_narrowed`, the defaults that `protected_paths` leaves out, without failing for it.

#### Scenario: SCN-974a — One more path

- GIVEN `protected_paths_extra: ["infra/**"]` and an agent that edits `infra/main.tf` and `CLAUDE.md`
- WHEN a tool runs `specgate harness run --req REQ-000`
- THEN the attempt fails naming both files

#### Scenario: SCN-974b — A list that drops the defaults

- GIVEN `protected_paths: [.gitlab-ci.yml]`
- WHEN a person runs `specgate harness doctor`
- THEN it warns that `CLAUDE.md` and the other defaults are left out, and names `protected_paths_extra`

<!-- specgate:trace status=Implemented feature=features/harness/REQ-974.feature actor=Agent kind=functional -->

### Requirement: REQ-975 — The project's commands in the sandbox

The system SHALL, with `sandbox: { runs: all }`, run in the sandbox every command `harness run` takes from the project — setup, architecture, tests, scenarios, principles and each quality check that has no image of its own — passing only the variables a check names; SHALL keep specgate, git, `pr_cmd` and the verdict on the host; SHALL gate what `--chain` merged in a worktree of its own in the sandbox, never in the working copy; and without the setting SHALL run them where it does today.

> The agent was isolated, and the tests it wrote then ran on the person's computer (#647).

#### Scenario: SCN-975a — Nothing on the host

- GIVEN a project with a setup, architecture, test and scenario command, a principle with `run=`, a local check and an adversary, and `runs: all`
- WHEN a tool runs `specgate harness run --req REQ-004`
- THEN the requirement passes and each of those commands ran in the sandbox, none on the host

#### Scenario: SCN-975b — Without the setting

- GIVEN the same project without `runs`
- WHEN a tool runs `specgate harness run --req REQ-004`
- THEN the agent ran in the sandbox and the commands on the host

#### Scenario: SCN-975c — A chain

- GIVEN the same project with `runs: all`
- WHEN a tool runs `specgate harness run --chain --req REQ-004`
- THEN the gate after the merge ran in the sandbox too, and no worktree is left

#### Scenario: SCN-975d — A new command key

- GIVEN the command keys `harness.config.yaml` reads
- WHEN a key is added that no test places
- THEN the suite fails

<!-- specgate:trace status=Implemented feature=features/harness/REQ-975.feature actor=Agent kind=functional -->

### Requirement: REQ-976 — No sandbox, no command

The system SHALL, with `sandbox: { runs: all }`, when the sandbox cannot be made, does not answer or is gone, run none of the project's commands on the host, fail the requirement naming the cause, and not spend another attempt on it.

#### Scenario: SCN-976a — The sandbox cannot be made

- GIVEN `runs: all` and an `sbx` that refuses to create a sandbox
- WHEN a tool runs `specgate harness run --req REQ-004`
- THEN it fails with the reason sbx gave, and no command ran

#### Scenario: SCN-976b — The sandbox is gone before the gate

- GIVEN a worktree whose sandbox was removed
- WHEN the gate runs
- THEN it stops at `sandbox`, names the sandbox, and no command ran

<!-- specgate:trace status=Implemented feature=features/harness/REQ-976.feature actor=Agent kind=functional -->

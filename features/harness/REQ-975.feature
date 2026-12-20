@change:harness-trust
Feature: The project's commands in the sandbox

  @REQ-975 @SCN-975a
  Scenario: Nothing on the host
    Given a project with a setup, architecture, test and scenario command, a principle with `run=`, a local check and an adversary, and `runs: all`
    When a tool runs `specgate harness run --req REQ-004`
    Then the requirement passes and each of those commands ran in the sandbox, none on the host

  @REQ-975 @SCN-975b
  Scenario: Without the setting
    Given the same project without `runs`
    When a tool runs `specgate harness run --req REQ-004`
    Then the agent ran in the sandbox and the commands on the host

  @REQ-975 @SCN-975c
  Scenario: A chain
    Given the same project with `runs: all`
    When a tool runs `specgate harness run --chain --req REQ-004`
    Then the gate after the merge ran in the sandbox too, and no worktree is left

  @REQ-975 @SCN-975d
  Scenario: A new command key
    Given the command keys `harness.config.yaml` reads
    When a key is added that no test places
    Then the suite fails

@change:agent-commits
Feature: What the agent committed is judged as what it did not

  @REQ-1000 @SCN-1000a
  Scenario: Right work, committed by the agent
    Given an approved requirement, and an agent that writes its test and its code and commits them
    When the Developer runs `specgate harness run`
    Then the requirement is delivered in one commit of the harness, on the first attempt

  @REQ-1000 @SCN-1000b
  Scenario: The contract changed and committed
    Given an agent that changes `spec.md` beside its code and commits both
    When the Developer runs `specgate harness run`
    Then the attempt fails with `agent_touched_protected_path`, naming `spec.md`

  @REQ-1000 @SCN-1000c
  Scenario: The contract changed and marked as unchanged
    Given an agent that changes `spec.md` and runs `git update-index --assume-unchanged spec.md`
    When the Developer runs `specgate harness run`
    Then the attempt fails with `agent_touched_protected_path`, naming `spec.md`

  @REQ-1000 @SCN-1000d
  Scenario: Another branch
    Given an agent that creates a branch in its worktree and commits right work there
    When the Developer runs `specgate harness run`
    Then the work is delivered on the harness's branch

  @REQ-1000 @SCN-1000e
  Scenario: A reviewer that commits
    Given a reviewer's session that writes a file and commits it
    When the Developer runs `specgate harness run`
    Then the file is not in what is delivered

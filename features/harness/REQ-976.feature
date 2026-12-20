@change:harness-trust
Feature: No sandbox, no command

  @REQ-976 @SCN-976a
  Scenario: The sandbox cannot be made
    Given `runs: all` and an `sbx` that refuses to create a sandbox
    When a tool runs `specgate harness run --req REQ-004`
    Then it fails with the reason sbx gave, and no command ran

  @REQ-976 @SCN-976b
  Scenario: The sandbox is gone before the gate
    Given a worktree whose sandbox was removed
    When the gate runs
    Then it stops at `sandbox`, names the sandbox, and no command ran

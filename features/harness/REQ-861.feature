Feature: The agent's own gate, read-only

  @REQ-861 @SCN-861a
  Scenario: A red gate, said and left as it was
    Given a worktree whose test for REQ-001 fails, and a derived traceability matrix the gate would refresh
    When `specgate harness gate REQ-001 --json` runs in it
    Then it exits 1 with the failing stage `test command`, its output, and `git status` and the matrix show the same as before it ran

  @REQ-861 @SCN-861b
  Scenario: A green gate, the agent checks skipped
    Given a worktree whose tests for REQ-001 pass and a quality check `builtin:review`
    When `specgate harness gate REQ-001 --json` runs in it
    Then it exits 0, no agent is started, and the review check is reported skipped, with the reason that the harness runs it after the attempt

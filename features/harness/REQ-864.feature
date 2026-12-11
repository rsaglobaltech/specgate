Feature: The reviewer reads the change from a file

  @REQ-864 @SCN-864a
  Scenario: The reviewer is told where the change is
    Given a worktree whose uncommitted change to REQ-001 edits `src/sum.ts`, and a quality check `builtin:review`
    When the gate runs the check
    Then the reviewer's prompt names `.specops/harness-feedback/REQ-001-review.diff` and `src/sum.ts`, does not hold the change's lines, and the file holds the whole change

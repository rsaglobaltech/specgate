@change:old-tests-stand
Feature: What changed in the person's working copy is said

  @REQ-1003 @SCN-1003a
  Scenario: An agent that writes outside its worktree
    Given an agent with no sandbox that delivers its requirement and adds a line to `spec.md` in the person's working copy
    When the Developer runs `specgate harness run`
    Then the requirement is delivered, and the run warns with `working_copy_changed`, naming `spec.md`

  @REQ-1003 @SCN-1003b
  Scenario: Changes the person had before
    Given a working copy with a file the person changed before the run
    When the Developer runs `specgate harness run` and the agent stays in its worktree
    Then the run does not warn with `working_copy_changed`

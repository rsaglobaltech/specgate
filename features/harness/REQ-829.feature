Feature: A sandbox of its own for each requirement

  @REQ-829 @SCN-829a
  Scenario: Two requirements, two sandboxes, none left
    Given `sandbox: { engine: sbx, kit: opencode, scope: requirement, setup: "touch .installed" }`, and REQ-006 and REQ-007 of ausleihe in change draft-ausleihe pending
    When the Developer runs `specgate harness run --req REQ-006 --req REQ-007`
    Then `sg-draft-ausleihe-req-006` and `sg-draft-ausleihe-req-007` were created, `touch .installed` ran once in each, each agent ran in its own sandbox, and after the run sbx has neither, their rules are gone and `.harness/sandboxes.json` records none

  @REQ-829 @SCN-829b
  Scenario: Kept for the worktree kept
    Given the same configuration
    When the Developer runs `specgate harness run --req REQ-006 --keep-worktrees`
    Then `sg-draft-ausleihe-req-006` is still in sbx and still recorded

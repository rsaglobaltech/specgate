Feature: An agent check with no agent is skipped, not passed

  @REQ-913 @SCN-913a
  Scenario: A review with no agent is skipped
    Given a harness gate whose quality stage has `builtin:review` with `gate: true`, and no agent or review profile configured
    When its agent checks run
    Then the review outcome is skipped, its reason naming `profile:` and the harness's agent, and it is not ok

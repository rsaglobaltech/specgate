Feature: A baseline only shrinks unless a check is accepted

  @REQ-940 @SCN-940a
  Scenario: A new finding is not recorded by a plain re-take
    Given a baseline whose list for `semgrep` holds the findings A and B, and a SARIF now reporting B and C
    When `specgate quality baseline` runs
    Then the list for `semgrep` holds only B, and the output says one kept, one fixed and one new not recorded, naming `--accept semgrep`

  @REQ-940 @SCN-940b
  Scenario: Accepting a check records it whole
    Given the same baseline and SARIF
    When `specgate quality baseline --accept semgrep` runs
    Then the list for `semgrep` holds B and C

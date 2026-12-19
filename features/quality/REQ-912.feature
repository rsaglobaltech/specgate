Feature: A SARIF check that writes no SARIF did not run

  @REQ-912 @SCN-912a
  Scenario: Exit 0 with no SARIF fails
    Given a gating check `scan` whose command exits 0 and whose `sarif:` names `out/scan.sarif`, which it never writes
    When the developer runs `specgate quality run --stage attempt`
    Then it exits 1 and says `scan` exited 0 without writing `out/scan.sarif`

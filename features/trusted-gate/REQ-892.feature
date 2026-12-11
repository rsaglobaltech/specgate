Feature: The gate's findings as GitHub annotations and SARIF

  @REQ-892 @SCN-892a
  Scenario: A failed gate written as SARIF
    Given a project where REQ-002 is Implemented with no test naming it, and no gate.yaml
    When the developer runs `specgate check --sarif gate.sarif`
    Then it exits 1, and gate.sarif is SARIF 2.1.0 with one run of `specgate`, a result of rule `strict_tdd_1` at level `error`, and every result with a message and a location

  @REQ-892 @SCN-892b
  Scenario: Annotations in GitHub Actions
    Given the same project
    When the developer runs `specgate check --ci` with `GITHUB_ACTIONS=true`
    Then it exits 1 and prints `::error` annotations, one for `strict_tdd_1` with `title=strict_tdd_1`

  @REQ-892 @SCN-892c
  Scenario: A waived finding is suppressed in SARIF
    Given the same project with a waiver of rule `tdd` for REQ-002 that has not expired
    When the developer runs `specgate check --sarif gate.sarif`
    Then it exits 0, and gate.sarif has a result of rule `gate_finding_waived` with a suppression whose justification names the reason

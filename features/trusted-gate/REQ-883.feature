Feature: When the reviews cannot be read

  @REQ-883 @SCN-883a
  Scenario: No token
    Given a branch that approves export-csv, in the CI of pull request 7, with no `GITHUB_TOKEN`
    When `specgate check` runs
    Then it fails with `approval_review_unavailable`, saying no token was given

  @REQ-883 @SCN-883b
  Scenario: GitHub refuses
    Given the same pull request, with a token that GitHub answers with 403
    When `specgate check` runs
    Then it fails with `approval_review_unavailable` naming 403

  @REQ-883 @SCN-883c
  Scenario: No pull request
    Given a branch that approves export-csv, on a machine with no pull request to read
    When `specgate check` runs
    Then it warns with `approval_review_not_checked` naming export-csv, and the gate passes

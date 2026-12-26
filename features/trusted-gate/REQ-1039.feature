@change:release-next-first
Feature: A release can be undone without a stored token

  @REQ-1039 @SCN-1039a
  Scenario: What the owner runs
    Given 1.12.1 published and failing, and 1.12.0 good
    When a maintainer runs the rollback as a dry run
    Then its summary has `npm dist-tag add` for 1.12.0 and `npm deprecate` for 1.12.1, with the reason, and nothing changes

  @REQ-1039 @SCN-1039b
  Scenario: npm was not moved yet
    Given npm's `latest` still names 1.12.1
    When a maintainer runs the rollback for real
    Then it fails saying so, with the two commands, and the other places do not change

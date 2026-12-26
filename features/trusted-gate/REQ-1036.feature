@change:archive-several
Feature: All of them are closed, or none

  @REQ-1036 @SCN-1036a
  Scenario: One is not delivered
    Given two delivered changes and a third with a requirement still Draft
    When the Developer runs `specgate archive` with the three
    Then it refuses with `archive_requirements_pending`, naming the third, the test command does not run and the three stay open

  @REQ-1036 @SCN-1036b
  Scenario: The suite fails
    Given two delivered changes and a failing test of another requirement
    When the Developer runs `specgate archive` with both
    Then it refuses with `archive_suite_failed` and both stay open

  @REQ-1036 @SCN-1036c
  Scenario: Two change the same requirement
    Given two delivered changes that both modify REQ-010
    When the Developer runs `specgate archive` with both
    Then it refuses naming both changes and REQ-010, and both stay open

  @REQ-1036 @SCN-1036d
  Scenario: Writing the second one fails
    Given two delivered changes, and a disk that refuses a file of the second
    When the Developer runs `specgate archive` with both
    Then it refuses with `archive_spec_update_failed`, and the files of the project are the ones it had before

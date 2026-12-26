@change:archive-several
Feature: Several changes are closed with one run

  @REQ-1035 @SCN-1035a
  Scenario: Three changes, one run
    Given three approved changes whose requirements are Implemented, and a test command that has not run on this code
    When the Developer runs `specgate archive` with the three identifiers
    Then the test command runs once and the three changes are archived

  @REQ-1035 @SCN-1035b
  Scenario: The same result as one by one
    Given two copies of a project with the same three delivered changes, two of them of the same capability
    When the Developer archives them together in one copy and one by one, in the same order, in the other
    Then the specifications, the matrix, `features/` and the archive folders are the same in both

  @REQ-1035 @SCN-1035c
  Scenario: What it would do, and the answer for a program
    Given two delivered changes
    When the Developer runs `specgate archive` on both with `--dry-run` and `--json`
    Then the answer has one entry per change, in the order given, and nothing is written

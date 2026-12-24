@change:affected-by-default
Feature: No change is closed without the whole suite

  @REQ-996 @SCN-996a
  Scenario: A failure the short runs did not see
    Given an approved change whose requirements are Implemented, and a test of another requirement that fails and that no short run selected
    When a person runs `specgate archive`
    Then it refuses with `archive_suite_failed`, naming the test command, and the change stays open

  @REQ-996 @SCN-996b
  Scenario: It passed already
    Given the same change with everything passing, and `specgate check --full` run on the same code
    When a person runs `specgate archive`
    Then the change is archived, and the test command did not run again

  @REQ-996 @SCN-996c
  Scenario: End-to-end tests nobody runs
    Given a project with `playwright.config.ts` and no command that runs Playwright
    When a person runs `specgate archive`
    Then it warns with `e2e_not_run`, and the change is archived

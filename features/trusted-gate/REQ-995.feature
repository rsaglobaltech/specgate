@change:affected-by-default
Feature: The tests that reach the change, by what knows it best

  @REQ-995 @SCN-995a
  Scenario: Jest knows
    Given a project whose `test_cmd` is `npx jest libs/common --ci`, with nothing else set, and a branch that changes one source file that two test files of `libs/common` and one of `libs/other` reach
    When the Developer runs `specgate check`
    Then those two test files run, and no other

  @REQ-995 @SCN-995b
  Scenario: What every test loads first
    Given a Jest project whose `setupFilesAfterEnv` file imports `src/clock.ts` through another file, and one test file that imports it
    When the Developer runs `specgate check` on a branch that changed `src/clock.ts`
    Then the whole suite runs, and it says that every test loads that file

  @REQ-995 @SCN-995c
  Scenario: Shared code
    Given a project of 10 test files, and a branch that changes a source file 4 of them reach
    When the Developer runs `specgate check`
    Then the whole suite runs, and it says that the change reaches 4 of 10 test files

  @REQ-995 @SCN-995d
  Scenario: A command it does not know
    Given a project whose `test_cmd` is `./run-everything.sh`
    When the Developer runs `specgate check` after a change
    Then the whole suite runs

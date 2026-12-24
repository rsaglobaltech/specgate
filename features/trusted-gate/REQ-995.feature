@change:affected-by-default
Feature: The tests that reach the change, by what knows it best

  @REQ-995 @SCN-995a
  Scenario: Jest knows
    Given a project whose `test_cmd` is `npx jest libs/common --ci`, with nothing else set, and a branch that changes one source file that two test files of `libs/common` and one of `libs/other` reach
    When the Developer runs `specgate check`
    Then those two test files run, and no other

  @REQ-995 @SCN-995b
  Scenario: A module and the ones that depend on it
    Given a Maven build whose module `web` depends on `core`, and a module `mail` on none, and a branch that changes a class of `core`
    When the Developer runs `specgate check`
    Then the tests of `core` and `web` run, and those of `mail` do not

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

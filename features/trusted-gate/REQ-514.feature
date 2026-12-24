@change:affected-by-default
Feature: A machine runs what the change touches, and CI runs everything

  @REQ-514 @SCN-514a
  Scenario: --ci with --affected
    Given the project of SCN-510a on its branch
    When a tool runs `specgate check --ci --affected --json`
    Then it ran the whole suite with `selection.mode` `full`, and has the finding `affected_ignored_ci` and no test file `cached`

  @REQ-514 @SCN-514b
  Scenario: The project asks for everything
    Given the project of SCN-510a on its branch, with `test_selection: whole`
    When the Developer runs `specgate check`
    Then the whole suite runs

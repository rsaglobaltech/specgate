@change:affected-by-default
Feature: What a short run says is one line

  @REQ-998 @SCN-998a
  Scenario: Forty of eight hundred
    Given a change that selects 40 of 800 test files
    When the Developer runs `specgate check`
    Then one line says 40 of 800, and no test file is named

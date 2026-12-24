@change:weak-proof
Feature: Code that asks if it is being tested is said

  @REQ-1010 @SCN-1010a
  Scenario: Right only under the runner
    Given a branch that adds to `src/` a line which reads `process.env.VITEST`
    When the Developer runs `specgate check --base main`
    Then it passes, with the warning `code_knows_its_tests`, naming the file and the line

  @REQ-1010 @SCN-1010b
  Scenario: The same in a test
    Given a branch that adds that line to a test file
    When the Developer runs `specgate check --base main`
    Then it does not warn with `code_knows_its_tests`

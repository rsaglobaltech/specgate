@change:affected-by-default
Feature: apply runs the tests that reach what it delivers

  @REQ-515 @SCN-515a
  Scenario: Nothing else reaches the code
    Given the project of SCN-510a with REQ-001 Approved and `test_cmd_affected` `node run-tests.js {files}`
    When a person runs `specgate apply REQ-001`
    Then REQ-001 is Implemented and the tests that ran were REQ-001's test file alone

  @REQ-515 @SCN-515b
  Scenario: The delivery breaks another requirement
    Given the same project, where REQ-002, delivered before, has a test that imports REQ-001's source file and now fails
    When a person runs `specgate apply REQ-001`
    Then REQ-002's test ran, REQ-001 is not Implemented, and the failure is shown

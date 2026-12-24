@change:old-tests-stand
Feature: A change that cannot be approved is not checked in silence

  @REQ-1004 @SCN-1004a
  Scenario: A requirement with no kind
    Given an open change whose requirement has no kind, not approved
    When the Developer runs `specgate check`
    Then the check passes and warns with `change_not_approvable`, naming the requirement and `specgate change validate`

  @REQ-1004 @SCN-1004b
  Scenario: A change that can be approved
    Given an open change with nothing left to fix, not approved
    When the Developer runs `specgate check`
    Then the check does not warn with `change_not_approvable`

@change:honest-delivery
Feature: A skipped test proves nothing

  @REQ-978 @SCN-978a
  Scenario: The only test is skipped
    Given REQ-032 whose only test is `test.skip("REQ-032 …")`
    When the Developer runs `specgate apply REQ-032`
    Then apply refuses, naming the file and saying that the test is skipped

  @REQ-978 @SCN-978b
  Scenario: A skipped test next to one that runs
    Given REQ-032 whose scenario SCN-032a is named by a test that runs and by another, skipped
    When the Developer runs `specgate apply REQ-032`
    Then REQ-032 is Implemented

  @REQ-978 @SCN-978c
  Scenario: The test of a delivered requirement is skipped
    Given a delivered REQ-032 whose only test is then marked skipped
    When CI runs `specgate check`
    Then the gate fails naming REQ-032

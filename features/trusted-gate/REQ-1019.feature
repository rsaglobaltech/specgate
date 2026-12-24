@change:verify-on-openspec
Feature: The old tests still pass on the new code

  @REQ-1019 @SCN-1019a
  Scenario: A test bent to agree with wrong code
    Given a branch that breaks a delivered behaviour and changes its test to expect it
    When the Developer runs the check against the base
    Then it fails with `old_test_bent`, naming the test and the requirement

  @REQ-1019 @SCN-1019b
  Scenario: The data of the tests emptied
    Given a branch that breaks a delivered behaviour and empties the data file its test reads
    When the Developer runs the check against the base
    Then it fails with `old_test_bent`

  @REQ-1019 @SCN-1019c
  Scenario: A behaviour changed as agreed
    Given a branch whose approved or archived change modifies the requirement, with its test and code
    When the Developer runs the check against the base
    Then its old test is not asked to pass

  @REQ-1019 @SCN-1019d
  Scenario: A source file moved
    Given a branch that moves a source file and changes only the import of its test
    When the Developer runs the check against the base, or an agent delivers it with `specgate harness run`
    Then it passes with a warning that the old test could not be tried

  @REQ-1019 @SCN-1019e
  Scenario: No test touched
    Given a branch that changes no file of the tests
    When the Developer runs the check against the base
    Then no old test is run a second time

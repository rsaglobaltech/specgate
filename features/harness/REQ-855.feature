Feature: An old red test is repaired, not left

  @REQ-855 @SCN-855a
  Scenario: The exception stated
    Given any requirement the harness hands to an agent
    When the harness builds the prompt
    Then the prompt says that the gate runs the whole test suite and that an older red test is repaired in its code within this attempt, not by changing that test or the specification

  @REQ-855 @SCN-855b
  Scenario: The scope kept otherwise
    Given any requirement the harness hands to an agent
    When the harness builds the prompt
    Then the prompt asks the agent to keep to the files the requirement, and such a repair, need, and no longer says "Do not touch unrelated files" with no exception

Feature: The harness level in the report

  @REQ-851 @SCN-851a
  Scenario: Attempts and prompt size beside the verdict
    Given three valid runs of claude sonnet at level H on `deliver`, all passed, with 1, 1 and 2 attempts and first prompts of 5400, 5600 and 5500 characters
    When the report is made
    Then the cell reads green 3/3 with its median time, `attempts 1` and `prompt 5500 chars`

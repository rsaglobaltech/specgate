Feature: The report compares the prompt profiles

  @REQ-872 @SCN-872a
  Scenario: Guided and lean side by side
    Given valid runs of claude sonnet at level H on `recover`: three guided, all passed, with 2, 1 and 1 attempts, and three lean, two passed, with 1 attempt each
    When the report is made
    Then the profiles table has a `guided` row with 3/3, 100 % and attempts 1, and a `lean` row with 2/3, 67 % and attempts 1, each with its median tokens, cost and seconds

  @REQ-872 @SCN-872b
  Scenario: Lean runs apart in the matrix
    Given the runs of SCN-872a
    When the report is made
    Then the matrix has a row `sonnet` whose H cell is 3/3, and a row `sonnet (lean prompt)` whose H cell is 2/3

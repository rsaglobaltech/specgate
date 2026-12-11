Feature: API-equivalent cost, from the tool or a price table, never invented

  @REQ-873 @SCN-873a
  Scenario: Codex priced from the table
    Given a valid codex run on model `gpt-5.6-terra` with 1,000,000 tokens in, of which 400,000 cache reads, and 100,000 out, no cost stated, and `.specgate/prices.json` giving that model input 1.25, output 10 and cacheRead 0.125
    When the report is made
    Then the run's API-equivalent cost is 0.75 + 0.05 + 1 = 1.8 dollars

  @REQ-873 @SCN-873b
  Scenario: No price, no cost
    Given the same run and no `.specgate/prices.json`
    When the report is made
    Then its cost is unknown — `—` in the table and null in the JSON — and no number is shown for it

  @REQ-873 @SCN-873c
  Scenario: The cost the tool stated wins
    Given a valid claude run that stated a cost of 0.42 and a table that prices its model
    When the report is made
    Then its API-equivalent cost is 0.42

  @REQ-873 @SCN-873d
  Scenario: Named for what it is
    Given a harness run whose profiles declare token prices
    When the Developer runs `specgate harness report`
    Then the money from the tokens is labelled `API-equivalent cost`, and the exam's matrix names its cost column `API-equivalent cost`

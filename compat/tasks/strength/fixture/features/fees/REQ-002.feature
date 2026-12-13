@change:draft-fees
Feature: Late fee

  @REQ-002 @SCN-002a
  Scenario: Three days late
    Given a visitor returns a book 3 days late
    When the fee is computed
    Then the fee is 1.50

  @REQ-002 @SCN-002b
  Scenario: A member
    Given a member returns a book 4 days late
    When the fee is computed
    Then the fee is 1.00

  @REQ-002 @SCN-002c
  Scenario: The cap
    Given a visitor returns a book 30 days late
    When the fee is computed
    Then the fee is 10.00

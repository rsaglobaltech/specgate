Feature: Cart total

  @REQ-003
  Scenario: Two items
    Given a cart with a book at 10 and a pen at 2
    When the customer looks at the total
    Then the total is 12

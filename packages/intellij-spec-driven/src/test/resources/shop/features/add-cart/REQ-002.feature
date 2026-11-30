Feature: Add to cart

  @REQ-002
  Scenario: One item added
    Given an empty cart
    When the customer adds a book
    Then the cart holds 1 item

# Delta — add-cart

## ADDED Requirements

### Requirement: REQ-002 — Add an item to the cart

The system SHALL add an item to the cart and count it.

#### Scenario: One item added

- GIVEN an empty cart
- WHEN the customer adds a book
- THEN the cart holds 1 item

<!-- specgate:trace status=Implemented feature=features/add-cart/REQ-002.feature kind=functional -->

### Requirement: REQ-003 — Cart total

The system SHALL sum the prices of the items in the cart.

#### Scenario: Two items

- GIVEN a cart with a book at 10 and a pen at 2
- WHEN the customer looks at the total
- THEN the total is 12

<!-- specgate:trace kind=business-rule feature=features/add-cart/REQ-003.feature -->

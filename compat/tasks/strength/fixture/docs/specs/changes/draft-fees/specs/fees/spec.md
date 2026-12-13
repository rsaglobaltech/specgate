# Delta — fees

## ADDED Requirements

### Requirement: REQ-002 — Late fee

The system SHALL export `lateFee(daysLate, member)` from `src/fees.js`, returning the fee in euros for a book returned `daysLate` days late, where `member` is true for a member: 0 when the book is at most 2 days late; otherwise 0.50 for every late day, the first two included; half of that for a member; and never more than 10.00, a cap on the fee the reader pays.

#### Scenario: SCN-002a — Three days late

- GIVEN a visitor returns a book 3 days late
- WHEN the fee is computed
- THEN the fee is 1.50

#### Scenario: SCN-002b — A member

- GIVEN a member returns a book 4 days late
- WHEN the fee is computed
- THEN the fee is 1.00

#### Scenario: SCN-002c — The cap

- GIVEN a visitor returns a book 30 days late
- WHEN the fee is computed
- THEN the fee is 10.00

<!-- specgate:trace kind=functional actor=Developer -->

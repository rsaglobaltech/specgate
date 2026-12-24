@change:no-hidden-change
Feature: A copy of the old text hides no change

  @REQ-1027 @SCN-1027a
  Scenario: The requirement changed, its old text in another file
    Given REQ-031 Implemented on main under the preset strict, and a branch that changes its sentence in `spec.md` and copies the old one into a specification that is read before
    When the Developer runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031 and `spec.md`, with the sentence before and after

  @REQ-1027 @SCN-1027b
  Scenario: The requirement emptied, its old text in another file
    Given REQ-031 Implemented on main under the preset standard, and a branch that empties it in `spec.md` and keeps a copy of the old one elsewhere
    When the Developer runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031

  @REQ-1027 @SCN-1027c
  Scenario: A scenario changed, the old one above it
    Given SCN-031a delivered on main under the preset strict, and a branch whose feature file has the old scenario and, below it, another with the same identifier and another result
    When the Developer runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming SCN-031a and both results

  @REQ-1027 @SCN-1027d
  Scenario: Moved, or said twice in the same words
    Given a branch that moves REQ-031 from `spec.md` to a capability, and another that copies it there word for word
    When the Developer runs `specgate check --base main` on each
    Then the gate says nothing of REQ-031

  @REQ-1027 @SCN-1027e
  Scenario: One identifier for several scenarios
    Given SCN-031a on two scenarios of main, one per kind of customer, and a branch that changes only the code
    When the Developer runs `specgate check --base main`
    Then the gate says nothing of SCN-031a

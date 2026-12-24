@change:reviewed-controls
Feature: What a delivered requirement says changes only by an approved change

  @REQ-983 @SCN-983a
  Scenario: The text of a delivered requirement deleted
    Given REQ-031 Implemented on main, and a branch that deletes the sentence of REQ-031 from the specification
    When CI runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031

  @REQ-983 @SCN-983b
  Scenario: The feature file deleted
    Given REQ-031 Implemented on main, and a branch that deletes the feature file with its scenarios
    When CI runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031 and the scenarios that are gone

  @REQ-983 @SCN-983c
  Scenario: A new meaning for a delivered id
    Given REQ-031 "Cancel an order" Implemented on main, and a branch where REQ-031 is "Export orders as CSV"
    When CI runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031 and both titles

  @REQ-983 @SCN-983g
  Scenario: A sentence corrected
    Given REQ-031 Implemented on main under the preset standard, and a branch that corrects a word of its sentence
    When CI runs `specgate check --base main`
    Then it warns with `contract_changed_on_branch` showing the sentence before and after, and the gate passes

  @REQ-983 @SCN-983h
  Scenario: The same correction under strict
    Given the same branch, and main under the preset strict
    When CI runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031

  @REQ-983 @SCN-983d
  Scenario: Changed by an approved change
    Given a branch with an approved and archived change that modifies REQ-031, and the specification saying what its delta says
    When CI runs `specgate check --base main`
    Then the gate does not fail with `contract_changed_on_branch`

  @REQ-983 @SCN-983e
  Scenario: The specification says more than was approved
    Given the same branch under the preset strict, where the specification of REQ-031 was edited again after the archive
    When CI runs `specgate check --base main`
    Then the gate fails with `contract_changed_on_branch` naming REQ-031

  @REQ-983 @SCN-983f
  Scenario: A requirement not delivered yet
    Given REQ-040 in Draft on main, and a branch that rewrites it
    When CI runs `specgate check --base main`
    Then the gate says nothing of REQ-040

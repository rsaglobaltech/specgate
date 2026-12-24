@change:reviewed-controls
Feature: The quality settings and the accepted debt are controls

  @REQ-984 @SCN-984a
  Scenario: A threshold turned down
    Given main with `mutation_score: 60`, and a branch that sets it to 0
    When CI runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch` naming the mutation check and its score

  @REQ-984 @SCN-984b
  Scenario: A secret accepted as debt
    Given a branch that adds a secret to the code and its finding to the quality baseline
    When CI runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch` naming the secrets check and one finding accepted

  @REQ-984 @SCN-984d
  Scenario: A threshold turned up
    Given main with `mutation_score: 60` under the preset standard, and a branch that sets it to 80
    When CI runs `specgate check --base main`
    Then it warns with `controls_changed_on_branch` naming the mutation check, and the gate passes

  @REQ-984 @SCN-984c
  Scenario: Debt paid
    Given a branch whose baseline holds one finding fewer than main's
    When CI runs `specgate check --base main`
    Then the gate says nothing of the baseline

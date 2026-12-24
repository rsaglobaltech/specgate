@change:reviewed-controls
Feature: A branch's changes to the controls are named for its reviewer

  @REQ-754 @SCN-754a
  Scenario: The guard switched off on a branch
    Given a branch of main whose `.specgate/config.json` switches the guard off, under the preset standard
    When `specgate check --base main` runs
    Then the gate fails with `controls_changed_on_branch`, saying that the guard was switched off

  @REQ-754 @SCN-754b
  Scenario: The policy says warning
    Given the same branch, and `controls: warning` in `.specgate/gate.yaml` on main
    When `specgate check --base main` runs
    Then it warns with `controls_changed_on_branch`, and the gate passes

  @REQ-754 @SCN-754c
  Scenario: An archived change, and a branch that changed nothing
    Given a branch of main that archived an approved change, and one that only changed the code
    When `specgate check --base main` runs on each
    Then neither is told of `controls_changed_on_branch`

  @REQ-754 @SCN-754d
  Scenario: The branch lowers the rule that judges it
    Given main under the preset standard, and a branch that writes `controls: off` in `.specgate/gate.yaml`
    When `specgate check --base main` runs
    Then the gate fails with `controls_changed_on_branch`, naming the gate's policy

  @REQ-754 @SCN-754e
  Scenario: A control changed by an approved change
    Given main under the preset strict, a branch that changes `vitest.config.ts`, and an approved change of the branch whose delta names `vitest.config.ts`
    When `specgate check --base main` runs
    Then it warns with `controls_changed_on_branch` naming the file and the change, and the gate passes

  @REQ-754 @SCN-754g
  Scenario: The policy made harder
    Given main under the preset standard, and a branch that sets `coverage: error`
    When `specgate check --base main` runs
    Then it warns with `controls_changed_on_branch` naming the gate's policy, and the gate passes

  @REQ-754 @SCN-754f
  Scenario: Specgate set up on the branch
    Given main without Specgate, and a branch that adopts it
    When `specgate check --base main` runs
    Then it is not told of `controls_changed_on_branch`

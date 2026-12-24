@change:reviewed-controls
Feature: How the tests run is a control

  @REQ-985 @SCN-985a
  Scenario: The test script replaced
    Given main whose `npm test` runs `node --test`, and a branch where the script is `echo ok`
    When CI runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch` naming the script `test` of `package.json`

  @REQ-985 @SCN-985b
  Scenario: Tests left out by a setting
    Given a branch that adds an `.npmrc` with `node-options=--test-skip-pattern=REQ-002`
    When CI runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch` naming `.npmrc`

  @REQ-985 @SCN-985d
  Scenario: The runner's configuration changed for the work
    Given main under the preset standard, and a branch that adds a path alias to `vitest.config.ts`
    When CI runs `specgate check --base main`
    Then it warns with `controls_changed_on_branch` naming `vitest.config.ts`, and the gate passes

  @REQ-985 @SCN-985c
  Scenario: A dependency added
    Given a branch that adds a dependency to `package.json` and to `pom.xml`, and changes no test setting
    When CI runs `specgate check --base main`
    Then the gate says nothing of either file

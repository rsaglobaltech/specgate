@change:promises-kept
Feature: A gate that no longer blocks in CI is a weakened control

  @REQ-1026 @SCN-1026a
  Scenario: The gate's step goes on when it fails
    Given main with the workflow `ci init` writes, and a branch that adds `continue-on-error: true` to the gate's step
    When the Developer runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch`, naming the workflow and `continue-on-error`

  @REQ-1026 @SCN-1026b
  Scenario: A command that always succeeds
    Given a GitLab project whose branch changes `specgate check` to `specgate check || true`
    When the Developer runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch`, naming `.gitlab-ci.yml`

  @REQ-1026 @SCN-1026c
  Scenario: The gate removed from CI
    Given a branch that deletes the only workflow that runs the gate
    When the Developer runs `specgate check --base main`
    Then the gate fails with `controls_changed_on_branch`, naming that workflow

  @REQ-1026 @SCN-1026d
  Scenario: Ordinary work on CI
    Given a branch that updates the Node version of that workflow, adds a job of its own with `continue-on-error: true` and moves the gate to another workflow
    When the Developer runs `specgate check --base main`
    Then the gate says nothing of the CI files

  @REQ-1026 @SCN-1026e
  Scenario: An approved change names the file
    Given the branch of SCN-1026a, with an approved change whose design names the workflow
    When the Developer runs `specgate check --base main`
    Then it is reported as a warning, and the gate passes

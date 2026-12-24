@change:clear-results
Feature: Checks left off are said when the level is turned on

  @REQ-1021 @SCN-1021a
  Scenario: A Node project tested with node --test
    Given a package.json whose test script is `node --test`, with neither Vitest nor Jest
    When the Developer runs `specgate quality init --level strict`
    Then it ends with exit code 0, names coverage and mutation as not on, with what each needs, and says that a test which checks nothing is not found

  @REQ-1021 @SCN-1021b
  Scenario: A project in another language
    Given a project with a pyproject.toml and no pom.xml, build.gradle or package.json
    When the Developer runs `specgate quality init --level strict`
    Then it says that coverage and mutation do not exist for this project, and names no npm package

  @REQ-1021 @SCN-1021c
  Scenario: Everything on
    Given a Node project with Vitest, its coverage provider and Stryker with its runner
    When the Developer runs `specgate quality init --level strict`
    Then it does not name coverage or mutation as not on

  @REQ-1021 @SCN-1021d
  Scenario: For a program
    Given the project of SCN-1021a
    When the Developer runs `specgate quality init --level strict --json`
    Then `quality.off` lists coverage and mutation, each with its reason

Feature: Stryker runs with the project's test runner

  @REQ-951 @SCN-951a
  Scenario: Vitest with its Stryker runner
    Given a package.json with vitest, @stryker-mutator/core and @stryker-mutator/vitest-runner
    When `specgate quality init --level strict` runs
    Then the mutation check runs `stryker run` with `--testRunner vitest`

  @REQ-951 @SCN-951b
  Scenario: The runner plugin is missing
    Given a package.json with vitest and @stryker-mutator/core only
    When `specgate quality init --level strict` runs
    Then the mutation check is written commented, naming @stryker-mutator/vitest-runner

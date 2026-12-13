Feature: A failed install says why

  @REQ-952 @SCN-952a
  Scenario: The install keeps its errors
    Given a Node project with a package-lock.json, one with a pnpm-lock.yaml and one with a yarn.lock
    When `specgate quality init` runs in each
    Then no install command carries `--silent` or `--reporter=silent`, and npm and pnpm print errors only

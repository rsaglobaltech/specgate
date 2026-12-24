@change:hostile-text
Feature: A pattern of the project that does not end is said

  @REQ-1012 @SCN-1012a
  Scenario: A pattern that never ends
    Given a principle with `forbid="(a+)+$"` and a file with a line of forty `a` and an exclamation mark
    When the Developer runs `specgate check`
    Then it fails with `principle_too_slow`, naming the principle and the file

  @REQ-1012 @SCN-1012b
  Scenario: A name with many wildcards
    Given a gate policy with a branch name of eight wildcards that does not match the branch
    When the Developer runs `specgate check`
    Then it answers as with any name that does not match

  @REQ-1012 @SCN-1012c
  Scenario: What matched before
    Given the names with wildcards of the guides, such as `src/**`, `*.ts` and `release/*`
    When each is matched with paths and branches
    Then each gives the answer it gave before

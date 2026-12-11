Feature: The changes a pull request carries

  @REQ-881 @SCN-881a
  Scenario: Approved on the branch
    Given a branch of main that approves the open change export-csv
    When `specgate check --base main` runs with the approval policy and no pull request
    Then it names export-csv as a change whose approval was not checked

  @REQ-881 @SCN-881b
  Scenario: Approved on the base, archived on the branch
    Given export-csv approved on main, and a branch that only archives it
    When `specgate check --base main` runs with the approval policy
    Then it names no change of the branch

  @REQ-881 @SCN-881c
  Scenario: Approved and archived on the branch
    Given a branch of main that approves export-csv and archives it
    When `specgate check --base main` runs with the approval policy and no pull request
    Then it names export-csv

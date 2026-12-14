Feature: The delivered scenarios run together

  @REQ-968 @SCN-968a
  Scenario: Every scenario passes
    Given a project with three delivered requirements with scenarios and a bdd_cmd with `{tags}`
    When `specgate check` runs
    Then the scenario command runs once, with the tags `@REQ-001 or @REQ-002 or @REQ-003`

  @REQ-968 @SCN-968b
  Scenario: One requirement's scenarios fail
    Given a project with three delivered requirements, one of whose scenarios fails
    When `specgate check` runs
    Then the gate fails naming that requirement only

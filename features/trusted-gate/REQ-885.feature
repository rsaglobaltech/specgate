Feature: The gate policy reads `usage_signal`

  @REQ-885 @SCN-885a
  Scenario: Off unless written
    Given a project with `.specgate/gate.yaml` saying `preset: strict` and no `usage_signal:`, and a delivered scenario no call names
    When `specgate validate . --strict --json` runs
    Then it passes, and no finding has a code starting with `usage_signal`

  @REQ-885 @SCN-885b
  Scenario: A value the policy does not know
    Given `.specgate/gate.yaml` with `usage_signal:` whose `required:` is `maybe` and that has no `calls:`
    When the policy is read
    Then it has the problems "usage_signal.required `maybe` is not true or warn" and "usage_signal.calls is not a list of calls", each with its fix

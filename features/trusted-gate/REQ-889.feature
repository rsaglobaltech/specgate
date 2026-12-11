Feature: `@no-usage-signal` exempts a scenario, listed with its reason

  @REQ-889 @SCN-889a
  Scenario: Exempt, with its reason
    Given `usage_signal:` with `required: true`, and delivered SCN-001a tagged `@no-usage-signal` whose description is `An internal rule: nothing a person does.`
    When `specgate validate . --strict --json` runs
    Then it passes, with `usage_signal_exempt` for SCN-001a whose message holds that reason

  @REQ-889 @SCN-889b
  Scenario: Exempt without a reason
    Given the same project, the scenario with no description
    When `specgate validate . --strict --json` runs
    Then it passes, with the warning `usage_signal_exempt_no_reason` for SCN-001a

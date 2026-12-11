Feature: A delivered scenario with no usage signal fails or warns

  @REQ-888 @SCN-888a
  Scenario: Required: the gate fails
    Given `usage_signal:` with `required: true`, `calls: ["analytics.track("]`, `paths: ["src/**"]`, and delivered SCN-001a that no call names
    When `specgate validate . --strict --json` runs
    Then it exits 1 with the error `usage_signal_missing` for SCN-001a, whose message names `analytics.track(` and `src/**`

  @REQ-888 @SCN-888b
  Scenario: Warn: reported, the gate passes
    Given the same project with `required: warn`
    When `specgate validate . --strict --json` runs
    Then it exits 0 with the warning `usage_signal_missing` for SCN-001a and a `usage_signal_summary` counting one missing

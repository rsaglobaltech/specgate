Feature: A delivered scenario's usage signal is found by its id

  @REQ-886 @SCN-886a
  Scenario: The scenario's own call
    Given `usage_signal:` with `calls: ["analytics.track("]` and `paths: ["src/**"]`, delivered SCN-001a, and `src/checkout.js` whose line 3 is `analytics.track("SCN-001a", { plan });`
    When `specgate validate . --strict --json` runs
    Then it passes with `usage_signal_found` for SCN-001a, file `src/checkout.js`, line 3

  @REQ-886 @SCN-886b
  Scenario: A call in a test file does not count
    Given the same policy, delivered SCN-001a, and `analytics.track("SCN-001a")` only in `src/checkout.test.js`
    When `specgate validate . --strict --json` runs
    Then SCN-001a has no usage signal

  @REQ-886 @SCN-886c
  Scenario: The requirement's id covers its scenarios, shared
    Given the same policy, delivered SCN-001a and SCN-001b of REQ-001, and `src/checkout.js` with `analytics.track("checkout", { req: "REQ-001" })` on line 5
    When `specgate validate . --strict --json` runs
    Then both scenarios have `usage_signal_shared` at `src/checkout.js` line 5, each saying it shares REQ-001's signal

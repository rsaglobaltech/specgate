Feature: A usage call is read as code

  @REQ-887 @SCN-887a
  Scenario: Split across lines, with optional chaining
    Given `calls: ["posthog.capture("]`, and `src/save.ts` whose lines 4 to 7 are `posthog?.capture(`, `  "note_saved",`, `  { scenario: "SCN-001a" },`, `);`
    When the usage signals are found
    Then SCN-001a's signal is `src/save.ts` line 4

  @REQ-887 @SCN-887b
  Scenario: Not in a comment, not in a string
    Given `calls: ["analytics.track("]`, and `src/a.js` holding `// analytics.track("SCN-001a")` and `const doc = 'analytics.track("SCN-001a")';` and nothing else
    When the usage signals are found
    Then SCN-001a has no usage signal

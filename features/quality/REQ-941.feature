Feature: A finding keeps its fingerprint when its file is renamed

  @REQ-941 @SCN-941a
  Scenario: A renamed file's debt passes
    Given a baseline holding a finding of src/old.js, and src/old.js renamed to src/new.js since the base with the flagged line unchanged
    When the check runs
    Then the finding in src/new.js is in the baseline and the check passes

  @REQ-941 @SCN-941b
  Scenario: A tool's `fingerprints` are read
    Given a SARIF result with `fingerprints` and no `partialFingerprints`
    When it is read
    Then its fingerprint is built from the tool's `fingerprints`, not from the line's text

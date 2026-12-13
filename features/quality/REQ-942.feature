Feature: A coverage report is matched by full path

  @REQ-942 @SCN-942a
  Scenario: Two files named alike are measured apart
    Given a change to src/a/index.ts and src/b/index.ts and an LCOV report of both where only src/a/index.ts's changed lines ran
    When coverage is measured
    Then src/b/index.ts's lines are named uncovered and src/a/index.ts's are not

  @REQ-942 @SCN-942b
  Scenario: An ambiguous entry is not guessed
    Given a change to src/a/index.ts and src/b/index.ts and a Cobertura report with one entry named index.ts
    When coverage is measured
    Then neither file takes that entry, and both are named as not in the report

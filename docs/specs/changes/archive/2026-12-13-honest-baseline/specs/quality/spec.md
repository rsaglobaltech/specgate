# Delta — quality

## ADDED Requirements

### Requirement: REQ-940 — A baseline only shrinks unless a check is accepted

The system SHALL, when `specgate quality baseline` runs without `--accept` on a check whose list the baseline already holds, keep in that list only the findings still found, never add one, and say for each check how many it kept, how many it dropped as fixed and how many new ones it did not record, naming `specgate quality baseline --accept <check>` to record them; a check with no list yet SHALL have its current findings recorded, and `--accept <check>` SHALL record that check's current findings whole.

#### Scenario: SCN-940a — A new finding is not recorded by a plain re-take

- GIVEN a baseline whose list for `semgrep` holds the findings A and B, and a SARIF now reporting B and C
- WHEN `specgate quality baseline` runs
- THEN the list for `semgrep` holds only B, and the output says one kept, one fixed and one new not recorded, naming `--accept semgrep`

#### Scenario: SCN-940b — Accepting a check records it whole

- GIVEN the same baseline and SARIF
- WHEN `specgate quality baseline --accept semgrep` runs
- THEN the list for `semgrep` holds B and C

<!-- specgate:trace status=Implemented feature=features/quality/REQ-940.feature actor=Developer kind=functional -->

### Requirement: REQ-941 — A finding keeps its fingerprint when its file is renamed

The system SHALL read a SARIF result's `fingerprints` as well as its `partialFingerprints`, and SHALL count a finding in a file renamed since the base as debt when the baseline holds its fingerprint under the file's old path.

#### Scenario: SCN-941a — A renamed file's debt passes

- GIVEN a baseline holding a finding of src/old.js, and src/old.js renamed to src/new.js since the base with the flagged line unchanged
- WHEN the check runs
- THEN the finding in src/new.js is in the baseline and the check passes

#### Scenario: SCN-941b — A tool's `fingerprints` are read

- GIVEN a SARIF result with `fingerprints` and no `partialFingerprints`
- WHEN it is read
- THEN its fingerprint is built from the tool's `fingerprints`, not from the line's text

<!-- specgate:trace status=Implemented feature=features/quality/REQ-941.feature actor=Developer kind=functional -->

### Requirement: REQ-942 — A coverage report is matched by full path

The system SHALL match a coverage report's entry to a changed file by its repository-relative path, by an absolute path inside the project, or by a path one of them ends with only when no other changed file or report entry matches it, so two files with the same name are measured apart; and SHALL name, beside the measure and without failing the check, each changed file with changed lines that the report does not hold, since a file with no executable code is left out of reports on purpose.

#### Scenario: SCN-942a — Two files named alike are measured apart

- GIVEN a change to src/a/index.ts and src/b/index.ts and an LCOV report of both where only src/a/index.ts's changed lines ran
- WHEN coverage is measured
- THEN src/b/index.ts's lines are named uncovered and src/a/index.ts's are not

#### Scenario: SCN-942b — An ambiguous entry is not guessed

- GIVEN a change to src/a/index.ts and src/b/index.ts and a Cobertura report with one entry named index.ts
- WHEN coverage is measured
- THEN neither file takes that entry, and both are named as not in the report

<!-- specgate:trace status=Implemented feature=features/quality/REQ-942.feature actor=Developer kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-222 — Only the findings a change adds fail the gate

The system SHALL read the SARIF a check writes and judge the check by its findings rather than its exit code: a finding whose fingerprint — the tool's own (`partialFingerprints` or `fingerprints`), or the rule, the file and the text of the flagged line with its neighbours, the file's old path counting for a file renamed since the base (REQ-941) — is in `.specgate/quality-baseline.json` is existing debt and does not fail it, and with `scope: diff` only findings in files the change touched count; `specgate quality baseline` SHALL record the current findings of a check that has no list yet and, for one that has, only drop the findings no longer found, as REQ-940 says, while `--accept <check>` records that check's current findings whole; and the gate's failure SHALL name each new finding as `path:line [rule] message`.

> Amended by honest-baseline: a re-taken baseline could grow silently, and a renamed file re-flagged its debt (#621).

#### Scenario: SCN-222a — Debt in the baseline passes, a new finding fails

- GIVEN a check whose SARIF reports one finding in src/a.js, and a baseline taken with it
- WHEN a second finding appears in src/a.js and the check runs
- THEN it fails naming only the new one, as `src/a.js:<line> [rule] message`, and says one is in the baseline

#### Scenario: SCN-222b — Moved code is not new code

- GIVEN the baselined finding's line moved two lines down, its text unchanged
- WHEN the check runs
- THEN it passes

<!-- specgate:trace actor=Developer feature=features/quality/REQ-222.feature kind=functional status=Implemented test=tests/unit/quality-baseline.test.ts -->

### Requirement: REQ-223 — The tests run the lines a change touched

The system SHALL, for a check whose `report` is a JaCoCo XML, LCOV or Cobertura file, measure the share of the executable lines changed since the base — committed or not, an untracked file counting whole — that a test ran, fail the check below `diff_coverage` (the level's when not set), name each uncovered changed line as `path:line` — every one in the JSON, the first twenty and a count for a person — match the report's entries to repository files as REQ-942 says, pass a change with no executable changed line, and fail a check whose report is missing.

> Amended by honest-baseline: report entries were matched by any path suffix and only twenty uncovered lines were named (#621).

#### Scenario: SCN-223a — Below the threshold, the uncovered lines are named

- GIVEN `diff_coverage: 80`, a change that adds five executable lines to src/a.js, and an LCOV report where a test ran three of them
- WHEN the check runs
- THEN it fails with 60%, naming the two lines no test ran

#### Scenario: SCN-223b — JaCoCo's package paths match the repository's

- GIVEN a change to src/main/java/com/shop/Order.java and a JaCoCo report of com/shop/Order.java where every changed line ran
- WHEN the check runs
- THEN it passes with 100%

<!-- specgate:trace actor=Developer feature=features/quality/REQ-223.feature kind=functional status=Implemented test=tests/unit/quality-measures.test.ts -->

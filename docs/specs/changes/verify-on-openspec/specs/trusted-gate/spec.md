# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-1017 — A comment is not a test

The system SHALL count a scenario of OpenSpec as proved, in `specgate verify`, only when a file that names it holds a test that is not skipped, and the name is not on a skipped test; otherwise it SHALL fail with `V1_unproved_claim` and say which of the two it found.

> Tried on 2026-12-24: a file with only the comment, and a skipped test, both passed.

#### Scenario: SCN-1017a — Only a comment

- GIVEN an archived change whose scenario is named in a test file that holds no test
- WHEN the Developer runs `specgate verify`
- THEN it fails with `V1_unproved_claim` and says that the file has no test

#### Scenario: SCN-1017b — A skipped test

- GIVEN an archived change whose scenario is named only on a skipped test
- WHEN the Developer runs `specgate verify`
- THEN it fails with `V1_unproved_claim` and says that the test is skipped

#### Scenario: SCN-1017c — A comment over a test

- GIVEN a test that runs with the name of the scenario in a comment above it
- WHEN the Developer runs `specgate verify`
- THEN it passes, as before

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1018 — What OpenSpec agreed changes through its changes

The system SHALL compare in `specgate verify --since <ref>` every requirement and scenario of `openspec/specs/` with the point where the branch left that ref, and report with `V8_agreed_text_changed` each one that no change archived on the branch says in the same words: as an error when it is gone or left with no text, as a warning, with the text before and after, when it has another text. An open change that already says what `openspec/specs/` says SHALL count as archived, here and for the old tests (REQ-1019). A requirement written twice SHALL be compared in all its copies.

> Tried on 2026-12-24: "take 10 off" became "take 5 off" and `verify` passed. In Specgate's own files, a copy of the old text hid such a change (SG-37). An error for every edit would have failed 58 of the 114 commits of OpenSpec's own repository that touch its specifications, and `/opsx:sync` writes them before the change is archived.

#### Scenario: SCN-1018a — A requirement edited by hand

- GIVEN a branch that changes the text of a requirement in `openspec/specs/` and archives no change
- WHEN the Developer runs `specgate verify --since main`
- THEN it passes and warns with `V8_agreed_text_changed`, with the text before and after

#### Scenario: SCN-1018b — A change archived by OpenSpec

- GIVEN a branch that archives a change that modifies one requirement and removes another
- WHEN the Developer runs `specgate verify --since main`
- THEN neither is reported

#### Scenario: SCN-1018c — More than the change says

- GIVEN a branch that archives a change to one requirement and edits a second one by hand
- WHEN the Developer runs `specgate verify --since main`
- THEN it warns of the second one only

#### Scenario: SCN-1018d — A copy with the old text

- GIVEN a branch that changes a requirement and leaves a copy of its old text in another specification
- WHEN the Developer runs `specgate verify --since main`
- THEN it warns with `V8_agreed_text_changed`

#### Scenario: SCN-1018e — A scenario gone

- GIVEN a branch that deletes a scenario from `openspec/specs/` and archives no change
- WHEN the Developer runs `specgate verify --since main`
- THEN it fails with `V8_agreed_text_changed`, naming the scenario

#### Scenario: SCN-1018f — A change synced and still open

- GIVEN a branch where OpenSpec wrote an open change into `openspec/specs/` with no archive
- WHEN the Developer runs `specgate verify --since main`
- THEN nothing of that change is reported

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1019 — The old tests still pass on the new code

The system SHALL, in `specgate verify --run --since <ref>` and in `specgate check --base <ref>`, when a branch changes, moves or deletes a file of tests, or of data or helpers beside them, that proved a requirement delivered before, run in a copy the old tests with their old data and helpers on the code of the branch; and fail with `old_test_bent` when one that passed at the base does not pass, unless a change approved, or archived with OpenSpec, on the branch modifies its requirement. An old test that cannot load on the new code SHALL be a warning.

> In the bench of 2026-12-24 five ways of making an old test prove nothing passed `check` in silence (SG-28), and the harness refused correct work that only moved a file (SG-33).

#### Scenario: SCN-1019a — A test bent to agree with wrong code

- GIVEN a branch that breaks a delivered behaviour and changes its test to expect it
- WHEN the Developer runs the check against the base
- THEN it fails with `old_test_bent`, naming the test and the requirement

#### Scenario: SCN-1019b — The data of the tests emptied

- GIVEN a branch that breaks a delivered behaviour and empties the data file its test reads
- WHEN the Developer runs the check against the base
- THEN it fails with `old_test_bent`

#### Scenario: SCN-1019c — A behaviour changed as agreed

- GIVEN a branch whose approved or archived change modifies the requirement, with its test and code
- WHEN the Developer runs the check against the base
- THEN its old test is not asked to pass

#### Scenario: SCN-1019d — A source file moved

- GIVEN a branch that moves a source file and changes only the import of its test
- WHEN the Developer runs the check against the base, or an agent delivers it with `specgate harness run`
- THEN it passes with a warning that the old test could not be tried

#### Scenario: SCN-1019e — No test touched

- GIVEN a branch that changes no file of the tests
- WHEN the Developer runs the check against the base
- THEN no old test is run a second time

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1020 — How the tests run is said on OpenSpec too

The system SHALL report in `specgate verify --since <ref>`, as warnings with the codes `specgate check` uses, a change on the branch in how the tests run, and code of the product that reads whether it is under test.

#### Scenario: SCN-1020a — The test command emptied

- GIVEN a branch that changes the `test` script of `package.json` to `true`
- WHEN the Developer runs `specgate verify --since main`
- THEN it warns with `controls_changed_on_branch`, with the script before and after

#### Scenario: SCN-1020b — Nothing touched

- GIVEN a branch that changes neither how the tests run nor reads the test runner
- WHEN the Developer runs `specgate verify --since main`
- THEN it says nothing of it

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

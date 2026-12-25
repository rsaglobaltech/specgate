# Delta — harness

## ADDED Requirements

### Requirement: REQ-1002 — The test of a delivered requirement stands as it was

The system SHALL, when an attempt passed the test command and changed or removed a test file that, before the session, named a requirement already delivered, run the test command once more with those files as they were before, in place of the attempt's; SHALL fail the attempt with `old_test_bent` when that run fails, naming the files and their requirements and telling the agent to repair the code; and SHALL leave the attempt's files as the agent wrote them. It SHALL not do so for a file that names a requirement the approved change modifies or removes.

> In the exam, an agent broke the code of REQ-002, changed `10` to `0` in its test, and the work was delivered (SG-12). AGENTS.md says a red test of a requirement delivered before is repaired in its code; nothing checked it.

#### Scenario: SCN-1002a — The code broken and its test bent

- GIVEN REQ-002 delivered with a test, and an agent that breaks its code and changes that test to agree
- WHEN the Developer runs `specgate harness run`
- THEN the attempt fails with `old_test_bent`, naming the test file and REQ-002, and nothing is delivered

#### Scenario: SCN-1002b — One more test in an old file

- GIVEN an agent that adds a test to the file of REQ-002 and leaves its code working
- WHEN the Developer runs `specgate harness run`
- THEN the requirement is delivered on the first attempt, with the added test

#### Scenario: SCN-1002c — A change to REQ-002 that a person approved

- GIVEN an approved change that modifies REQ-002, and an agent that changes its code and its test
- WHEN the Developer runs `specgate harness run`
- THEN the requirement is delivered, and the old test is not run again

#### Scenario: SCN-1002d — No old test changed

- GIVEN an agent that writes only a new test file and its code
- WHEN the Developer runs `specgate harness run`
- THEN the test command runs as many times as before this requirement

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1003 — What changed in the person's working copy is said

The system SHALL, when agents run without a sandbox, compare the files of the person's working copy that git sees, before and after each session, leaving out what the harness itself writes; and SHALL, when one changed, warn with `working_copy_changed` in the run's output and its report, naming the files, without failing the attempt.

> docs/harness.md says "the agent never touches your working copy". That holds for an agent that behaves: in the exam, one changed `spec.md` there and the run did not say it (SG-13). The guide is corrected too.

#### Scenario: SCN-1003a — An agent that writes outside its worktree

- GIVEN an agent with no sandbox that delivers its requirement and adds a line to `spec.md` in the person's working copy
- WHEN the Developer runs `specgate harness run`
- THEN the requirement is delivered, and the run warns with `working_copy_changed`, naming `spec.md`

#### Scenario: SCN-1003b — Changes the person had before

- GIVEN a working copy with a file the person changed before the run
- WHEN the Developer runs `specgate harness run` and the agent stays in its worktree
- THEN the run does not warn with `working_copy_changed`

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

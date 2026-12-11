# Delta — harness

## ADDED Requirements

### Requirement: REQ-863 — The gate's output and the findings, whole, in a file

The system SHALL, when the gate's output or the reviewer's findings handed to the next attempt run longer than the prompt shows whole (60 lines or 4,000 characters), write them whole to a file under `.specops/harness-feedback/` in the worktree and give the prompt the file's path, its length in lines, the first line that points at a place in the code (`path:line`), and its first lines; SHALL show a shorter text whole in the prompt, as before; SHALL keep that directory out of git, so that no commit carries it and no lane or write-scope check counts it; and SHALL, on `--resume` in a worktree that still has the file, hand the agent the whole text again.

> The prompt kept the last 4,000 characters: on a long output the first error, usually the one that matters, was the part dropped (#586).

#### Scenario: SCN-863a — A long gate output, whole in a file

- GIVEN a gate output of 500 lines whose first error, `src/sum.ts:12`, is on line 3
- WHEN the next attempt's prompt for REQ-001 is built
- THEN the prompt names `.specops/harness-feedback/REQ-001-gate.txt`, says it has 500 lines, names `src/sum.ts:12` and shows the output's first lines, and the file holds the 500 lines

#### Scenario: SCN-863b — A short gate output, in the prompt as before

- GIVEN a gate output of 5 lines
- WHEN the next attempt's prompt for REQ-001 is built
- THEN the prompt shows the 5 lines and names no file

#### Scenario: SCN-863c — The files are not the agent's work

- GIVEN a worktree where the harness wrote the gate's output to `.specops/harness-feedback/`
- WHEN `git status` runs and the work is committed
- THEN neither shows the directory

<!-- specgate:trace status=Implemented feature=features/harness/REQ-863.feature actor=Developer kind=functional -->

### Requirement: REQ-864 — The reviewer reads the change from a file

The system SHALL write the change the `builtin:review` check judges whole to `.specops/harness-feedback/<REQ>-review.diff` in the worktree and give the reviewer's prompt that path and the list of files it touches, with the lines added and removed in each, instead of the change itself; and SHALL inline the change, as before, only when the file cannot be written.

> The change was inlined up to 60,000 characters on every review, whether the reviewer needed all of it or not (#586).

#### Scenario: SCN-864a — The reviewer is told where the change is

- GIVEN a worktree whose uncommitted change to REQ-001 edits `src/sum.ts`, and a quality check `builtin:review`
- WHEN the gate runs the check
- THEN the reviewer's prompt names `.specops/harness-feedback/REQ-001-review.diff` and `src/sum.ts`, does not hold the change's lines, and the file holds the whole change

<!-- specgate:trace status=Implemented feature=features/harness/REQ-864.feature actor=Developer kind=functional -->

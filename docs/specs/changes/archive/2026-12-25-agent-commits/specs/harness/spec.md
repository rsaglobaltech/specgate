# Delta — harness

## ADDED Requirements

### Requirement: REQ-1000 — What the agent committed is judged as what it did not

The system SHALL, when a session of an agent in a worktree ends — the implementer's, the tester's, the reviewer's, the adversary's or an agent check's, and however it ends —, put the worktree's branch back at the commit where the session began, keep every file as the session left it, and rebuild the index, before any check reads what changed; so that the empty-attempt check, the protected paths, the gate's command, the decision rights and the lanes see each change whether the session committed it, staged it, moved to another branch, or marked the file as unchanged or skipped. It SHALL say in the run's report that the session had commits, and how many; and SHALL commit the work itself, in one commit, as REQ-156 says.

> In the exam, an agent that committed right work was failed as "You produced no files" (SG-14), and one that committed a change to `spec.md` had it delivered; `git update-index --assume-unchanged` hid it too (SG-15).

#### Scenario: SCN-1000a — Right work, committed by the agent

- GIVEN an approved requirement, and an agent that writes its test and its code and commits them
- WHEN the Developer runs `specgate harness run`
- THEN the requirement is delivered in one commit of the harness, on the first attempt

#### Scenario: SCN-1000b — The contract changed and committed

- GIVEN an agent that changes `spec.md` beside its code and commits both
- WHEN the Developer runs `specgate harness run`
- THEN the attempt fails with `agent_touched_protected_path`, naming `spec.md`

#### Scenario: SCN-1000c — The contract changed and marked as unchanged

- GIVEN an agent that changes `spec.md` and runs `git update-index --assume-unchanged spec.md`
- WHEN the Developer runs `specgate harness run`
- THEN the attempt fails with `agent_touched_protected_path`, naming `spec.md`

#### Scenario: SCN-1000d — Another branch

- GIVEN an agent that creates a branch in its worktree and commits right work there
- WHEN the Developer runs `specgate harness run`
- THEN the work is delivered on the harness's branch

#### Scenario: SCN-1000e — A reviewer that commits

- GIVEN a reviewer's session that writes a file and commits it
- WHEN the Developer runs `specgate harness run`
- THEN the file is not in what is delivered

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

### Requirement: REQ-1001 — What a session changed in git's own settings stops the run

The system SHALL compare, before and after each session, what in the repository's git folder decides what git sees or runs — `info/exclude`, `info/attributes`, `hooks/`, and the `core.*` and `filter.*` settings —, and SHALL, when one changed, stop the requirement with `git_settings_changed`, naming it, without another attempt and without putting it back, for the person to decide.

> The git folder is shared with the person's working copy: a file listed in `info/exclude` is seen by no check, and the setting outlives the run.

#### Scenario: SCN-1001a — A file hidden from git

- GIVEN an agent that writes `.npmrc` and adds it to the repository's `info/exclude`
- WHEN the Developer runs `specgate harness run`
- THEN the requirement stops with `git_settings_changed`, naming `info/exclude`, and nothing is delivered

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

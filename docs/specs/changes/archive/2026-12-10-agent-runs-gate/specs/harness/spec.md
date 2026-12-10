# Delta — harness

## ADDED Requirements

### Requirement: REQ-861 — The agent's own gate, read-only

The system SHALL offer `specgate harness gate <REQ>`, run in a worktree, which runs the gate `harness run` runs after an attempt on that requirement, with the same settings, and reports each stage, the stage that failed, its output and its hint; SHALL skip, and say it skipped, the quality checks that start another agent (`builtin:review`, `builtin:adversary`); SHALL leave the worktree as it found it, marking no requirement and committing nothing; and SHALL exit 0 when the gate is green and 1 when it is red.

> Measured on 2026-12-09: the agent learnt that the gate refused it only once its attempt was spent; on a red test left from before (#594) it spent a whole attempt to learn it.

#### Scenario: SCN-861a — A red gate, said and left as it was

- GIVEN a worktree whose test for REQ-001 fails, and a derived traceability matrix the gate would refresh
- WHEN `specgate harness gate REQ-001 --json` runs in it
- THEN it exits 1 with the failing stage `test command`, its output, and `git status` and the matrix show the same as before it ran

#### Scenario: SCN-861b — A green gate, the agent checks skipped

- GIVEN a worktree whose tests for REQ-001 pass and a quality check `builtin:review`
- WHEN `specgate harness gate REQ-001 --json` runs in it
- THEN it exits 0, no agent is started, and the review check is reported skipped, with the reason that the harness runs it after the attempt

<!-- specgate:trace status=Implemented feature=features/harness/REQ-861.feature actor=Developer kind=functional -->

### Requirement: REQ-862 — The prompt names the gate, with this specgate's path

The system SHALL, when the agent runs on the machine the harness runs on, tell it in its prompt to check its work before it stops with `harness gate <REQ>` called through the specgate running the harness — `specgate` when the one on the PATH is that one, otherwise `node` and the absolute path of its `bin/specgate.js` — and to stop, not look for another way, when its permissions refuse it; SHALL call `ask` the same way; SHALL let Claude Code run that command where the harness already grants it the test command; and SHALL, when the agent runs in a sandbox that cannot reach that path, keep the prompt's rule not to run `specgate`.

> Measured on 2026-12-10: called as `/usr/local/bin/node <bin> …`, the command was refused on every Claude run by the permission list the person gave (`Bash(node *)`, `Bash(specgate *)`), and `ask` with it.

#### Scenario: SCN-862a — On the machine, the command with its path

- GIVEN a harness run with no `sandbox:` and the agent `claude -p --permission-mode acceptEdits < {prompt_file}`
- WHEN the prompt for REQ-001 is built and the agent command is prepared
- THEN the prompt holds the gate command for REQ-001 through this specgate — `specgate` or `node` with the absolute path of its `bin/specgate.js` — no longer says not to run `specgate`, and the agent's permissions allow that command

#### Scenario: SCN-862b — In a sandbox, as before

- GIVEN a harness run whose `sandbox:` names a container image
- WHEN the prompt for REQ-001 is built
- THEN it does not name the gate command, and still says not to run `specgate` yourself

<!-- specgate:trace status=Implemented feature=features/harness/REQ-862.feature actor=Developer kind=functional -->

# Delta — harness

## ADDED Requirements

### Requirement: REQ-856 — An agent that judges is told its own job

The system SHALL give an agent the harness starts to judge a requirement's work — the reviewer of `builtin:review`, the adversary of `builtin:adversary` and of the probe after a green gate, and the advisory reviewer of `review_profile` — a prompt of its role: titled with its job and the requirement, opening with what it is to do and to return, keeping the requirement, its scenarios and the project's rules, and carrying no implementer's title, Definition of done or reviewer findings; and SHALL tell the advisory reviewer to change no file, that what it says is handed to the implementer as advice, and why the gate rejected the previous attempt.

> Measured on 2026-12-09: every judging agent was handed "Implement REQ-NNN" with the implementer's Definition of done; the advisory reviewer was given no word of reviewing at all.

#### Scenario: SCN-856a — The reviewer

- GIVEN a harness gate with a `builtin:review` check
- WHEN its reviewer is started
- THEN its prompt is titled `Review REQ-NNN`, says to change no file and to answer `VERDICT: PASS` or `VERDICT: FAIL` with its reasons, carries the diff and the requirement, and has no `Implement` title and no Definition of done

#### Scenario: SCN-856b — The adversary

- GIVEN a harness gate with a `builtin:adversary` check
- WHEN its adversary is started
- THEN its prompt is titled `Try to break REQ-NNN`, asks for one test and nothing else, carries the requirement, and has no `Implement` title and no Definition of done

#### Scenario: SCN-856c — The advisory reviewer

- GIVEN a run with a `review_profile` whose first attempt failed the gate
- WHEN the advisory reviewer is started before the second attempt
- THEN its prompt is titled `Review REQ-NNN`, says to change no file and that what it says goes to the implementer as advice, carries why the gate rejected the previous attempt, and has no `Implement` title and no Definition of done

<!-- specgate:trace status=Implemented feature=features/harness/REQ-856.feature actor=Developer kind=functional -->

# Delta — agent-integration

## ADDED Requirements

### Requirement: REQ-859 — An answer `agent ask` cannot read is asked again, then said

The system SHALL, when the agent of `agent ask` changed a file and `.specgate-ask.json` is missing, not JSON, or not one object, run the agent once more in the same copy with a prompt that says why the file could not be read, the files it changed and the answer's shape, and tells it to change no other file; and, when the file still cannot be read, SHALL add a warning `ask_answer_unreadable` naming the file and why, with a fix, and keep the plan's changes.

> Measured on 2026-12-09: a broken answer file was read as `{}`, silently: the plan lost its reasons and its checks.

#### Scenario: SCN-859a — The answer is mended when asked again

- GIVEN an agent that changes `spec.md` and writes `.specgate-ask.json` that is not JSON, and writes it as one JSON object when asked again
- WHEN the person runs `agent ask`
- THEN the agent runs twice, the second prompt says `.specgate-ask.json could not be read` and why, and the plan carries the mended reasons with no warning

#### Scenario: SCN-859b — The answer stays unreadable

- GIVEN an agent whose `.specgate-ask.json` is never JSON
- WHEN the person runs `agent ask`
- THEN the agent runs twice and no more, and the plan carries its change and a warning `ask_answer_unreadable` with the file, the reason and a fix

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-859.feature actor=Developer kind=functional -->

### Requirement: REQ-860 — The `Stop` hook lets a red gate go once told, and says so to the person

The system SHALL, in the `Stop` hook, refuse the agent's stop while the gate is red at most once per message of the person's, with the findings for the agent — a hook that refused until the gate turned green could keep a session in a loop no one can end — and, on a later stop of the same message with the gate still red, SHALL let the session end and show the person, as a message of the hook's, that the gate is still red, the work not finished, and the findings with their fixes.

> Measured on 2026-12-09: the second stop wrote the findings to standard error with exit 0, which Claude Code shows neither to the agent nor to the person.

#### Scenario: SCN-860a — The first stop on a red gate

- GIVEN a red gate and a message of the person's not yet refused
- WHEN the agent stops
- THEN the stop is refused (exit 2) with the findings for the agent

#### Scenario: SCN-860b — The second stop, still red

- GIVEN a red gate and a message of the person's already refused once
- WHEN the agent stops again
- THEN the session ends (exit 0) and the hook prints `{"systemMessage": …}` saying the gate is still red, the work not finished, and the findings with their fixes

<!-- specgate:trace status=Implemented feature=features/agent-integration/REQ-860.feature actor=Developer kind=functional -->

# Discover: no-silent-failures

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #590. Two places where an agent's work goes wrong and nobody is told.

`specgate agent ask` has the agent change the specification in a copy and
write a short answer file: why each file changes, which checks to run, what it
read. When that file is missing or broken it was read as empty, without a
word: the plan reaches the person with no reasons and the default check.

The `Stop` hook refuses the agent's stop while the gate is red — once per
message of the person's, so a session can never be trapped in a loop of
"fix it" and "still red". The second stop is let through, and what the hook
says then goes to its standard error, which the agent never sees and the
person does not either. The session ends looking finished, with the gate red.

## Use case

1. The agent's answer file cannot be read: it is asked once more, with what was wrong; if it still cannot be read, the person is told, with the file and a fix.
2. The agent stops with the gate red: it is refused once, with the findings.
3. It stops again, still red: the session ends, and the person sees that the gate is still red and the findings.

## Acceptance criteria

- AC-1: A missing or broken answer file, after the agent changed something, is asked for once more with why it could not be read.
- AC-2: Still unreadable, it is a warning with the file, the reason and a fix; the plan still carries the agent's changes.
- AC-3: The Stop hook keeps blocking at most once per message of the person's — a hook that blocks until the gate is green can trap a session — and this is stated in the requirement.
- AC-4: When it lets a red gate through, the person is shown that the gate is still red and its findings.

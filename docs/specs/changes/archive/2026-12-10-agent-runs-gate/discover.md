# Discover: agent-runs-gate

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

An agent inside `specgate harness run` may not check its own work. Its prompt says "Do not run `specgate` yourself: … the `specgate` on your PATH may not even be this project's version", and hands it a list of rules instead. It learns that the gate refused its work only after the attempt is spent, and a run has three attempts. The review of microsoft/FreeHand (issue #585) names this as the costliest friction left: the model is told what will be checked, but cannot run the check.

## Use case

1. The harness starts an agent on REQ-007 in its worktree.
2. The prompt names one command, with the full path of the specgate that runs the harness, that checks REQ-007 as the harness gate will.
3. The agent writes the test and the code, runs that command, reads what is red, fixes it, and runs it again until it is green.
4. The agent stops; the harness runs its own gate, as before, and that gate alone decides.

## Acceptance criteria

- AC-1: The agent can run its requirement's gate from its worktree, with the same stages the harness gate runs, except the checks that start another agent.
- AC-2: Running it changes nothing: no requirement marked, no commit, no file left changed.
- AC-3: The prompt names the command through the specgate running the harness, not whichever is on the PATH, in the form a permission list already allows (`specgate`, or `node` and its path); where the agent cannot reach that path (a sandbox), the prompt stays as it was.
- AC-4: The harness gate after the attempt is unchanged and still decides.

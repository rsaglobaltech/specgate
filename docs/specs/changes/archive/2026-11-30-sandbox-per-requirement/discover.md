# Discover: sandbox-per-requirement

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The Harness can run each agent inside an isolated sandbox, one per module of a
change (REQ-698). Several requirements of one module then share the sandbox:
whatever one agent installed, left running or wrote outside its worktree, the
next agent finds. The Developer wants each requirement to start clean and leave
nothing behind, as a worktree already does on the host.

Two things held this back. A new sandbox took about 40 seconds to start, and
installing the toolchain in it took another 12 to 14 seconds. And the agent's
provider credentials had to reach the sandbox without the key entering it.

Measured on 2026-11-30:

- A sandbox made from a saved template starts in 3 to 4 seconds.
- Codex and OpenCode with OpenAI models answered inside a sandbox. Their only
  credential in it was a placeholder; the proxy held the key.
- A sandbox with no credential for its provider fails at the agent's first call.
  Codex answered 401; Claude said "Not logged in".

## Use case

1. The Developer sets the Harness to give each requirement its own sandbox, made
   from a template prepared once.
2. `specgate harness doctor` says, for each agent, whether the sandbox will hold
   the credential its provider needs, and how to store it when it does not.
3. The run starts each requirement in a new sandbox. When the requirement ends,
   passed or failed, its sandbox is removed.

## Acceptance criteria

- AC-1: With one setting, each requirement runs in a sandbox of its own, made for
  it and removed when it ends. A sandbox per module stays the default.
- AC-2: An interrupted run, or one asked to keep its worktrees, keeps the
  sandbox too, so `--resume` continues in it.
- AC-3: The sandboxes can be made from a template the Developer prepared, so one
  starts in seconds.
- AC-4: Before a run, the doctor names each agent whose provider has no
  credential stored for the sandboxes, with the command that stores it. The run
  refuses to start, as it does for an agent that does not answer.

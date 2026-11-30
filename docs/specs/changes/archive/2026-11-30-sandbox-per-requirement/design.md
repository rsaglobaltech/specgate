# Design: sandbox-per-requirement

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/Sandbox.ts`: `SandboxConfig` gains `scope`
  (`module` by default, or `requirement`) and `template`. `readSandbox` reads and
  checks both.
- `scripts/lib/sandbox-registry.ts`: a sandbox is made for a "unit", which is
  the module or the requirement. The record keeps `scope` and `template`.
- `scripts/lib/sbx.ts`: `sbxCreate` passes `-t <template> --pull never` when it
  is given a template. `sbxSecrets()` reads `sbx secret ls --json`.
- `scripts/harness/run/requirement.ts`: opens the requirement's sandbox, and
  removes it in the `finally` that already removes the worktree.
- `scripts/harness/doctor.ts`: `credentialOf(agent)` returns the provider an
  agent needs. `checkAgent` checks it against `sbxSecrets()` when the engine is
  sbx.
- `scripts/lib/config-keys.ts`: adds `sandbox.scope` and `sandbox.template`.

## Mechanisms

- **AC-1.** With `scope: requirement`, `sandboxBase` names the sandbox
  `sandboxNameOf(change, requirement)`, and `ensureSandbox` makes it as it does
  for a module: in its own folder, with the hosts of `allow` and the `setup`.
  `processOneRequirement`'s `finally` removes the worktree, then calls
  `removeSandbox` for that record: its rules, the sandbox, its folder and its
  record. That happens on pass and on fail alike.
- **AC-2.** That `finally` already keeps the worktree when the run was
  interrupted or `--keep-worktrees` was given; the sandbox stays in those same
  two cases. On `--resume`, a worktree that survived lies inside the sandbox's
  folder. `openWorktree` calls `ensureSandbox` for it with the requirement scope,
  which returns the record when sbx still has the sandbox. When sbx does not,
  `ensureSandbox` makes the sandbox again on the same folder, whose name is the
  same.
- **AC-3.** `sbxCreate(name, kit, workspace, template)` runs
  `sbx create --name <name> -t <template> --pull never <kit> <workspace>`.
  `--pull never` uses a template saved with `sbx template save` and fetches
  nothing. A template the machine does not have fails the create, and that
  failure is the requirement's reason, as for any create (REQ-698).
- **AC-4.** `credentialOf(agent)` reads the program and `-m`/`--model`:
  - `claude` needs `anthropic`.
  - `codex` needs `openai`.
  - `opencode` with `-m p/…` needs `p`; with the provider `opencode`, or no
    model, it needs a custom secret whose targets include `opencode.ai`.
  - Any other program returns null and is not checked.

  `sbxSecrets()` keeps only global secrets: they are the ones a new sandbox gets.
  A missing credential sets `installed: true, answered: false`, the reason
  "sbx holds no <p> credential for the sandboxes", and the fix:
  - `sbx secret set openai --oauth` for OpenAI;
  - `sbx secret set <p>` for the other services;
  - `sbx secret set-custom --host opencode.ai --env OPENCODE_API_KEY --value-stdin` for OpenCode's own provider.

  The check comes before the probe and needs no network. `agentPreflight`
  passes the settings' sandbox, so `harness run` refuses through the same
  `failed()` (REQ-691). The JSON adds `credential: { provider, held }` to each
  agent.

## Channels

`sbx` on the PATH, or `SPECGATE_SBX`, as before. The fake sbx used by the tests
learns `-t`, `--pull` and `secret ls --json`.

## Decisions

- The sandbox is removed in the requirement's own `finally`, not when the change
  is archived. Archive and `harness sandboxes --prune` (REQ-700, REQ-701) still
  find any sandbox an interruption left, because each one is recorded.
- A failed requirement removes its sandbox too. The branch keeps the agent's
  commits, and a retry starts clean, which is the point of the requirement
  scope.
- Only global secrets count. A secret scoped to one sandbox cannot reach a
  sandbox that does not exist yet.
- The doctor does not run an agent inside a sandbox to test its credential. That
  would cost a sandbox and a model call per agent. Reading `sbx secret ls` gives
  the same answer for the 401 and "Not logged in" cases measured.

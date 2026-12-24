# Lanes, roles and limits

What the harness's agent may do, and who decides: split the work into lanes so
no session grades its own tests, cap what one requirement may cost, keep the
agent away from the files that define its contract, and wait for the people who
hold each role to approve.

**You need:** a project where `specgate harness run` already works
([The harness](harness.md), [Agent setup](agent-setup.md)).

## A tester and an implementer

One agent that writes both the code and the tests that judge it can make the
tests agree with whatever it wrote. `lanes:` splits each attempt into two
sessions, in this order:

```yaml
# harness.config.yaml
lanes: [tester, implementer]
```

1. The **tester** writes the failing tests the requirement's scenarios call
   for, and no production code.
2. The **implementer** writes the code that makes them pass, and changes no
   test.

Each role stays in its lane. After the tester, any file it wrote that is not a
test is put back; after the implementer, any test it changed is put back. Each
one is reported as `lane_crossed`, naming the role and the file. Build
manifests (`package.json`, `pom.xml`, `build.gradle`) are left to either. A
test is a file the derived matrix counts as one: a name such as `a.test.ts`,
`test_a.py`, `a_test.go` or `ATest.java`, or a file under `test/`, `tests/`,
`src/test/` or `e2e/`.

Each session gets `SPECGATE_LANE` (`tester` or `implementer`) in its
environment, so one agent command can serve both. The run record names both
lanes for each attempt. `lanes:` combines with `attempt_profiles`, and the
profile of the attempt runs both lanes. It also combines with `review_profile`,
whose reviewer still runs first on a retry. The only value accepted is
`[tester, implementer]`. 0.35 called this key `roles:`; 1.0 refuses the old
spelling and `specgate migrate 1.0` renames it, because `roles:` now names
people (below).

## A budget per requirement

```yaml
# harness.config.yaml
max_cost_usd: 5
```

The harness adds up the `cost` each session reports in its final usage line,
which `specgate harness events` writes for Claude Code. Once a requirement's
total reaches the limit, no further session starts for it, whether that is the
implementer after the tester or a retry. When the limit is reached between the
tester and the implementer, the implementer does not start and the requirement
fails with `budget_exceeded`, what it spent and the limit, without being gated.
When it is reached by an attempt's last session, the gate still judges that
attempt; no retry starts after it. An agent that reports no cost counts as free, and
the run warns `cost_unknown` once per requirement. `--budget-seconds` and
`--max-requirements` limit the whole run; this limits one requirement.

The agent is told its limits (REQ-858): its prompt has a `## Your limits`
section with the seconds its session may run (`timeouts.agent`), which attempt
this is out of how many, and, when they are set, `max_cost_usd` and
`max_tokens` with what the requirement's earlier sessions already spent.

The whole run, and tokens, have ceilings too (REQ-585):

```yaml
max_run_cost_usd: 20      # no requirement starts once the run's sessions reported $20
max_tokens: 2000000       # one requirement's input, output and cache tokens
require_known_cost: true  # a session that reports no cost fails (cost_unknown)
timeouts: { agent: 1800, setup: 600, tests: 300, review: 600 }   # seconds; else --timeout
```

An agent that cannot run now (out of quota) gives way to the next profile of
`attempt_profiles` (REQ-586).

## What the agent may not touch

The agent works against a contract, and editing the contract would make a green
gate meaningless. By default it may not change `spec.md`, `AGENTS.md`,
`AI_RULES.md`, `features/**/*.feature`, `docs/specs/**`, `.specops.lock`, or
`harness.config.yaml`. Nor may it change the files that steer an agent:
`CLAUDE.md`, `.claude/**`, `.cursor/**`, `.mcp.json`, and the CI file of each
provider `ci init` writes: `.github/**`, `.gitlab-ci.yml`,
`azure-pipelines.yml` and `Jenkinsfile`. An attempt that does fails with `agent_touched_protected_path`, and the next
attempt is shown the files, with the diff of any it edited. A new file under
the contract paths is allowed — a feature file, a file under `docs/specs/` —
because a requirement may need one; editing or deleting an existing one is
not. A new instruction file is not allowed either: a `CLAUDE.md` or a hook the agent
creates steers the next session as surely as an edited one.
`protected_paths_extra:` adds paths to the list, `protected_paths:` replaces
it — `specgate harness doctor` names the defaults it leaves out — and
`allow_paths:` names exceptions.

An agent may commit its own work or not: when its session ends the harness undoes
its commits, keeps the files, and judges everything that changed. What passes is
one commit of the harness. A session that changes what git sees or runs — hooks,
`info/exclude`, `core.*` or `filter.*` settings — stops the run with
`git_settings_changed`: your working copy shares them, so they are left for you to
look at, and so is the worktree. Install git hooks in `setup_cmd:`, not in the
session.

Nor may it bend the test of a requirement delivered before. When an attempt
changes or removes a test file that named one, the test command runs once more
with that file as it was; if it fails, the attempt does too, with `old_test_bent`.
One that cannot load, because a file moved, is only said: `old_test_not_tried`.
Adding tests is fine, and so is a requirement an approved change modifies. A test
that names no requirement, a helper or a snapshot is not compared.

Without a sandbox an agent can still write in your working copy. If it changed
during a session, the run says which files, `working_copy_changed`, and goes on:
it may have been you. Files git ignores are not looked at.

**Its environment.** The agent inherits the shell's variables, credentials
included; each run names the ones that look like secrets. `agent_env:` lists
what it gets instead — those, plus `PATH`, the home and temp folders, the locale
and the harness's own `SPECGATE_*` (REQ-587):

```yaml
agent_env: [ANTHROPIC_API_KEY]
```

**In a container.** `sandbox:` runs the agent, its reviewer and its adversary
in an image that holds the agent's CLI, as you, seeing the worktree, the prompt
and the events folder at their own paths and nothing else, with no network
unless `network: default` (REQ-588). `dependency_cache: true` points every
package manager's download cache at `.harness/cache/`, so a second worktree
installs from disk (REQ-589):

```yaml
sandbox: { image: ghcr.io/acme/claude-agent:1, network: none, engine: docker }
dependency_cache: true
```

**The project's commands too.** The tests run code the agent has just written,
and by default they run on your machine. `runs: all` runs them where the agent
runs (REQ-975), with either engine:

```yaml
sandbox: { image: ghcr.io/acme/claude-agent:1, network: default, runs: all }
```

| What | Without `runs: all` | With it |
| --- | --- | --- |
| The agent, its reviewer and its adversary | sandbox | sandbox |
| `setup_cmd`, `arch_cmd`, `test_cmd`, `bdd_cmd`, principles with `run=` | your machine | sandbox |
| Quality checks | their image, or your machine | their image, or the sandbox |
| specgate, git, the verdict, `pr_cmd` | your machine | your machine |

A command gets none of your variables, only those a check names in `env:`, so
the image or `setup` must bring what the tests need: the toolchain, and
`network: default` if they download. With `--chain` the merged commit is gated
in a worktree of its own, not in your working copy. If the sandbox is missing,
the requirement stops with the reason and nothing runs on your machine instead
(REQ-976).

## Approvals and role packages

A requirement of a 1.0 change is built once the change is approved, each
layer by its owner ([reviewing changes](reviewing-changes.md#a-person-approves-the-draft));
until then the harness skips it with `harness_not_approved`.

What a role asks of the work goes in `harness/<role>.md`, written once
(ADR-0045):

```markdown
---
role: security
owner: sec@acme.eu
version: 2
applies-to:
  capability: [payments]
---
Never log a card number. Validate every amount on the server.
```

It applies when every dimension it lists (`kind`, `capability`, `tag`)
matches the requirement. The prompt gets it under "Role constraints", the
review check gives one line of advice per package, and the live view, the
run record and `harness report` name each package as `role@version`.

## The agent checks its own work

The agent can check its own work before it stops. Its prompt names
`specgate harness gate REQ-NNN` as the specgate running the harness: plain
`specgate` when that is the one on the PATH, otherwise `node` and the path of
its `bin/specgate.js`. A permission list that allows `specgate` or `node`
lets it through. It runs the gate the
harness runs after the attempt, with the same settings, except the checks
that start another agent (`builtin:review`, `builtin:adversary`). It marks
nothing, commits nothing and leaves the worktree as it was. The harness's own
gate still decides. Claude Code is allowed that command beside the tests. An
agent in a [sandbox](harness.md#agents-per-module-checked-first-a-swarm-in-sandboxes)
cannot reach that path, so its prompt does not name the command.

## Prompt profiles

`prompt_profile` in `harness.config.yaml` chooses how the harness speaks to its
agent (REQ-870). What must hold does not change; only how much is said:

| Profile | The prompt |
| --- | --- |
| `guided` (default) | As always: AGENTS.md quoted with its header, the Definition of done with its reasons, a precedent when `prompt_precedents: true` |
| `lean` | Of Specgate's block in AGENTS.md only `## Never` and `## Project rules` (your own text outside the block stays), the Definition of done as its hard rules one line each, no precedent |

`specgate harness prompt REQ-007` names the profile above the prompt. A frontier
model may do better with `lean`, a smaller one worse; measure it on your models
before you switch. Specgate's maintainers compare them with the compatibility
exam: `specgate compat run --level H --prompt-profile lean`, and `compat report`
gives pass rate, attempts, tokens, cost and time per model, level and profile.

Money computed from tokens is an *API-equivalent cost*: what the tokens cost at
the provider's API prices. A subscription does not pay it. The exam takes the
tool's own figure, or prices the tokens from `.specgate/prices.json` (dollars
per million tokens; cache prices default to the input price); with no price for
the model the cost is unknown, never guessed (REQ-873):

```json
{ "gpt-5.6-terra": { "input": 1.25, "output": 10, "cacheRead": 0.125 } }
```

## What the next attempt is told

The next attempt is told what the gate said: whole when it is short, and when
it is long, the start of it, the first line that points at the code, and the
file in the worktree that holds all of it, `.specops/harness-feedback/REQ-NNN-gate.txt`.
A reviewer's findings go the same way, and a `builtin:review` check reads the
change from `REQ-NNN-review.diff` there. Git ignores that folder: no commit
carries it, and no lane or write-scope check counts it.

## Next

- [The harness](harness.md): one turn in sequence, worktrees and chains
- [Agent setup](agent-setup.md): profiles, ladders and reviewers

# Comparison: `specgate` vs. alternatives

Every tool on this page helps an agent build from a specification. They differ
in what happens after the agent says it is done. **OpenSpec**, GitHub
`spec-kit` and **Kiro** make sure a change is written down and planned;
Specgate's difference is that delivery is checked by fixed rules, in your CI: a
test must name each requirement, the gate must pass, and, at the strict level, a
test that runs the code without checking it fails.

> **Bias disclosure.** This is written by the maintainers of `specgate`. Where
> we lose, we say so. The other columns come from each tool's own
> documentation, reviewed in December 2026; corrections are welcome.

## 1. At-a-glance matrix

| Capability | `specgate` | OpenSpec | GitHub `spec-kit` | Kiro | Rules files (`AGENTS.md`, Cursor rules) |
|---|:-:|:-:|:-:|:-:|:-:|
| Spec before code, as files in the repo | ✅ | ✅ | ✅ | ✅ | ⚠️ prose only |
| Change lifecycle (propose → apply → archive) | ✅ | ✅ **their idea first** | ⚠️ specify → plan → tasks → implement | ⚠️ requirements → design → tasks | ❌ |
| A person approves before the agent delivers | ✅ `change approve`, at a terminal only | ❌ | ❌ | ⚠️ approval between phases, in the IDE | ❌ |
| Delivery refused until a test names the requirement and passes | ✅ `apply`, `check` in CI | ❌ unchecked tasks ask, `--yes` skips | ❌ | ⚠️ with your own hook | ❌ |
| **A test that tests nothing fails** (mutation on the changed lines) | ✅ at the strict level, on Java and on Node with Vitest or Jest: PIT, Stryker, scored per change | ❌ | ❌ | ⚠️ with your own hook | ❌ |
| Coverage of the changed lines, with a threshold | ✅ | ❌ | ❌ | ⚠️ with your own hook | ❌ |
| Existing debt as a baseline that only shrinks | ✅ | ❌ | ❌ | ❌ | ❌ |
| Guards on the agent's session; sealed acceptance tests | ⚠️ plugin hooks, sealed by hash; not a barrier: [the attacks](what-was-measured.md#when-an-agent-is-told-to-cheat) | ❌ | ❌ | ⚠️ hooks, editable by the agent's user | ❌ |
| Traceability matrix generated from the tests | ✅ | ❌ | ❌ | ❌ | ❌ |
| From a Jira ticket or a client brief | ✅ `propose --from-ticket`, `--from-brief` | ❌ | ❌ | ❌ | ❌ |
| Quality and security checks in Docker, no account | ✅ secrets, dependencies, SpotBugs, Semgrep, SonarQube | ❌ | ❌ | ❌ | ❌ |
| Works with any agent | ✅ Claude Code, Codex, Cursor, Copilot, OpenCode and more | ✅ 30+ assistants | ✅ | ❌ Kiro's own IDE and CLI | ✅ |
| Results its maintainers publish | ⚠️ mixed: 16 → 33 of 36 against agents given only the task; 17 → 15 of 30 against agents with good written instructions ([both exams](what-was-measured.md)) | none found | none found | none found | — |
| Commands to learn before the first pull request | ⚠️ 7 | ✅ a few slash commands | ✅ a few slash commands | ✅ none: it is the IDE | ✅ none |

✅ supported · ⚠️ partial, or possible with your own work · ❌ not provided

## 2. When each tool wins

### `specgate` wins when…

- an agent writes most of the code and you need more than its word that a
  requirement is delivered;
- green builds have hidden tests that check nothing, and you want the gate to
  catch them on the lines each change touched;
- a person must approve scope before delivery, and whoever reviews the pull
  request should be told when an approval or a control changed;
- work arrives as Jira tickets or client briefs, and you need a traceability
  matrix or an audit trail.

### OpenSpec wins when…

- you want the change lifecycle and delta specs with the smallest surface, and
  no gate: OpenSpec is lighter, has a few slash commands and works with more
  assistants. If you do not want an enforced gate, it fits better. The detail:
  [Specgate or OpenSpec](vs-openspec.md).

### GitHub `spec-kit` wins when…

- you want a guided specify → plan → tasks → implement flow for new features,
  from GitHub, with consistency checks between the spec, the plan and the
  tasks, and you will run tests and quality gates yourself.

### Kiro wins when…

- your team works in one AI IDE and wants specs, design and tasks generated in
  it, with hooks you write for your own checks.

### Rules files win when…

- the project is small or short-lived, and a page of conventions the agent
  reads is all the structure it needs.

## 3. When `specgate` loses

| Scenario | What hurts | Recommendation |
|---|---|---|
| **Solo developer, a throwaway prototype** | The gate costs more than the project is worth | Rules files, or OpenSpec |
| **You only want specs written down, not enforced** | Approvals, tests per requirement and the gate are friction you do not want | OpenSpec |
| **No Docker available** | The quality checks run in Docker | The spec gate still works; quality checks with `runner: local` and the tools installed |
| **No Node.js allowed** | The CLI needs Node 22 or later | The Docker image, or the Maven / Gradle plugin |
| **One IDE for the whole team, no portability concern** | The CLI duplicates part of what the IDE does | Kiro |

## 4. Migration paths

### From OpenSpec → `specgate`

The delta format is deliberately the same, so the specs come across as-is.

1. `specgate init` in the repo — it adopts it and never overwrites an existing file.
2. Move `openspec/changes/<id>/` to `docs/specs/changes/<id>/` and add a
   `change.yaml` (`specgate propose <id>` writes one to copy).
3. Move `openspec/specs/<capability>/spec.md` to
   `docs/specs/capabilities/<capability>/spec.md`.
4. `specgate change validate` — the `ADDED`/`MODIFIED`/`REMOVED` grammar is
   compatible; what it will flag is missing RFC-2119 keywords and scenario
   steps that are prose rather than `- GIVEN` bullets.
5. Add a `<!-- specgate:trace kind=functional -->` comment to each
   requirement (`functional`, `non-functional` or `business-rule`):
   `change approve` refuses a requirement without `kind=`. `uc=… cmd=…` in the
   same comment are optional; without them a requirement still archives, with
   `-` in those matrix columns.
6. For each open change: a person approves it (`specgate change approve
   <id>`, at a terminal), then a test that names each of its requirements,
   `specgate apply` until each is Implemented, then `specgate archive <id>`.
   An open change OpenSpec would archive with unticked tasks stays open here
   until its tests pass.

**Do not migrate** if what you valued was the smaller surface. Steps 4 and 5
are the tax for the matrix and the CI gate; if you do not want those, you do
not want this tool.

### From `spec-kit` → `specgate`

1. Run `npx @rsaglobaltech/specgate@latest init --config specgate.yaml --out ./next`
   (a YAML file with the wizard's answers; without `--config` the wizard asks).
2. Copy your existing `spec-kit` artefacts into the generated `docs/specs/`.
3. Run `specgate check` — it will tell you what's missing in the traceability matrix.
4. Keep `spec-kit` running for 1 release cycle as a parallel checker.

### From `.cursorrules` → `specgate`

1. Generate a project with `specgate init`.
2. Move your Cursor rules into `AGENTS.md`, below the block Specgate keeps there.
3. Reference the generated traceability matrix from your rules so Cursor
   reads them on every prompt.

### From plain `README.md` → `specgate`

1. Generate a project as above.
2. Copy the existing README into `docs/specs/glossary.md`.
3. Optionally, `specgate pack init --out ./domain-packs --name "<your domain>"`
   writes an empty domain-pack skeleton; fill it with the requirements from
   your module list.

## 5. References

- [OpenSpec](https://github.com/Fission-AI/OpenSpec) — reviewed 2026-12 (1.13): the change lifecycle and delta specs this tool's lifecycle is built on.
- [GitHub spec-kit](https://github.com/github/spec-kit) — reviewed 2026-12.
- [Kiro specs](https://kiro.dev/docs/specs/) — reviewed 2026-12.
- [Cursor rules](https://docs.cursor.com/context/rules-for-ai), [AGENTS.md](https://agents.md/).

Pull requests with corrections are welcome — see
[CONTRIBUTING.md](../CONTRIBUTING.md).

## Next

- [Specgate or OpenSpec](vs-openspec.md) — the closest comparison, in detail
- [Tests that test nothing fail](quality.md) — the quality gate this page is about
- [Start](start.md) — install it and pick your path

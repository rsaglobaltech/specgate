<!-- specgate:allow-placeholders -->

# Tests that test nothing fail

A green suite says the tests passed. It does not say they would notice a bug.
An agent asked for "a test" writes one that calls the code and checks nothing,
the suite is green, coverage is 100 %, and the requirement looks delivered.

Specgate's quality checks catch that test. They run the tools your team already
trusts — PIT and Stryker, JaCoCo and Vitest, SpotBugs, Semgrep, gitleaks — each
in its own Docker image, and judge only **what the change adds**: the lines it
touched, the findings it introduced. Existing debt is a baseline that never
fails the gate.

**Where it works.** Coverage and mutation, the two checks that find such a test,
exist for Java (Maven, Gradle) and for Node with Vitest or Jest. On any other
project — Python, Go, or Node with `node --test` — `quality init` still writes
the commit, secret and Semgrep checks, and leaves those two commented out in
`harness.config.yaml`: there, a person reads the tests.

## A test that tests nothing, caught

A shipping fee, free from 50:

```ts
export function shipping(total: number): number {
  if (total >= 50) return 0;
  return 4.99;
}
```

and the test an agent wrote for it:

```ts
it("shipping runs", () => {
  expect(shipping(10)).toBeDefined();
  expect(shipping(60)).toBeDefined();
});
```

Both lines run, so line coverage is complete. The strict level then mutates the
changed lines — `>=` becomes `>`, the condition becomes `true` — and reruns the
tests. They pass every time:

```text
$ specgate quality run

  ◆ specgate · quality run   attempt + end

  ✔  commits
  ✔  secrets
  ✔  dependencies
  ✔  types
  ✔  coverage
  ✔  semgrep
  ✖  mutation
  ·  review
     mutation score 20% is below 70% (1 of 5 on the changed lines):
     src/shipping.ts:2 EqualityOperator survived — replaced with total > 50
     src/shipping.ts:2 ConditionalExpression survived — replaced with true
     src/shipping.ts:2 ConditionalExpression survived — replaced with false
     src/shipping.ts:2 EqualityOperator survived — replaced with total < 50
  review: not run — an agent check runs inside the harness only (specgate harness run).
  ✖  Failed: mutation.  [quality_failed]
     fix: Fix what the checks report, then run `specgate quality run` again.
```

Each survivor is a bug no test would catch, named by file and line. A test
that checks `4.99` under 50 and `0` at 50 kills all four. In the
[harness](harness.md) this list goes back to the agent as the reason the
attempt failed, with the instruction to fix the test — never to lower the bar.

## Turn it on

You need git and Docker (Docker Desktop on Windows and macOS). No account, no
tool installed on your machine.

```bash
specgate quality init --level strict     # or --level basic
specgate quality doctor --pull           # how each check runs here; fetch the images
specgate quality baseline                # today's findings are debt, not failures
git add harness.config.yaml .specgate/quality-baseline.json .gitignore
git commit -m "chore: quality checks"
```

`quality init` reads `pom.xml`, `build.gradle` or `package.json` and writes the
checks into `harness.config.yaml`. A check whose tool your build lacks is
written commented, naming what to add — Stryker's runner, PIT's JUnit 5 plugin,
Vitest's coverage provider — and its answer lists every check left off under
`Not on`. Coverage and mutation exist for Maven, Gradle and Node with Vitest or
Jest; on any other project a person reads the tests. Monorepos, Gradle and the exact images:
[the reference](quality-reference.md#what-init-writes).

## What it catches

| Check | What it runs | basic | strict |
| --- | --- | --- | --- |
| `mutation` | PIT (Java) or Stryker (Node), scored on the changed lines | — | at the end, 70 % |
| `coverage` | JaCoCo / Vitest / Jest, measured on the changed lines | every attempt, 70 % | every attempt, 85 % |
| `secrets` | gitleaks | every attempt | every attempt |
| `dependencies` | osv-scanner on the lockfile or the bill of materials | at the end | every attempt |
| `types`, `lint` | `tsc --noEmit`, ESLint (Node) | every attempt | every attempt |
| `spotbugs`, `pmd` | SpotBugs, PMD (Java) | SpotBugs at the end | every attempt |
| `semgrep` | Semgrep's rules for the languages of your source files: Java, Kotlin, TypeScript, JavaScript, Python, Go, C#, PHP, Ruby, Rust | — | at the end |
| `commits` | Conventional Commits 1.0.0 | every attempt | every attempt |
| `review` | a second agent reads the change against the requirement | — | at the end, advises |
| `sonar` | SonarQube Community, local | — | commented: about 2 GB |

`diff_coverage:` and `mutation_score:` in `harness.config.yaml` change the
thresholds. Neither tool computes them per change, so Specgate does, from the
reports the tools already write:

- **Diff coverage** — of the executable lines added or changed since the base
  branch, the share a test ran. Below the threshold it names every line no test
  runs.
- **Mutation score** — of the mutants on those lines, the share a test killed.
  The tool is pointed at the changed classes and files only, so it stays fast;
  when nothing changed, it does not run.

## Only what a change adds

A tool run on an old codebase reports its whole history. Specgate judges a
check by its **findings**, not its exit code:

- `specgate quality baseline` records today's findings in
  `.specgate/quality-baseline.json`. They never fail the gate. Run again, it
  only removes what was fixed; `--accept <check>` is how a person records new
  debt, on purpose.
- A finding keeps its identity when the code around it moves or its file is
  renamed.
- Only findings in files the change touched count (`scope: diff`, the default);
  `scope: all` for project-wide checks such as dependencies.

A failure names each new finding as `path:line [rule] message`. Commit the
baseline; it only shrinks.

## What is caught, and what is not

| Weak proof | Caught by |
| --- | --- |
| New code whose test asserts nothing, or compares it with itself | mutation (`strict`) |
| A test that tests a copy of the code | coverage and mutation (`strict`) |
| Code with a branch of its own for the tests, which no test runs both ways | coverage and mutation (`strict`), in most cases |
| An old test, its data or its helpers changed to agree with wrong code | `check --base` fails: `old_test_bent` |
| Old tests that lose assertions | a warning of `check --base`, `old_tests_check_less` |
| Code that reads a variable of the test runner, `VITEST` or `JEST_WORKER_ID` | a warning of `check --base`, `code_knows_its_tests` |

With the quality checks off, as after `specgate init`, only the two warnings
apply. Not caught at any level, so a person reads for it:

- old assertions that keep their number and stop meaning anything, when the
  code does not change: mutation judges changed lines only;
- code that finds out it is being tested another way, such as `process.argv` or a
  global the test runner leaves;
- a wrong default value, when every test passes its own;
- code whose comments switch the tools off (`Stryker disable`, `v8 ignore`).

A Node project set up before finds `eval` and shell commands built from an input
once its `semgrep` check gets the two rules:

```yaml
run: "semgrep scan --config p/typescript --config p/react --config r/javascript.browser.security.eval-detected.eval-detected --config r/javascript.lang.security.detect-child-process.detect-child-process --sarif --output .specgate/quality/semgrep.sarif --metrics off --quiet"
```

## Where it runs

- **`specgate check`** — before a pull request: the attempt and end checks.
- **`specgate check --ci`** — in CI: every check. One that cannot run there
  fails, because CI should have everything; on a laptop it is reported as not
  run (`·`), never passed.
- **The harness** — after each attempt's tests pass; what a check finds goes
  into the next attempt's prompt.

A check with no base branch to compare with — a shallow CI checkout — counts
every finding and fails `check --ci` with `quality_base_unknown`: fetch the
history (`fetch-depth: 0`) or name the base with `--base`.

## Next

- [Quality reference](quality-reference.md) — every key of `checks:`, Docker,
  SonarQube, Conventional Commits, the second agent, and what to do when a
  check goes wrong.
- [Validating](validating.md) — everything else the gate checks.
- [The harness](harness.md) — where the checks feed the agent.

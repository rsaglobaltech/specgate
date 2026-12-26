<!-- specgate:allow-placeholders — this file documents the {{VAR}} template syntax. -->
# 🚗 End-to-end tutorial — building **Smart Parking**

A step-by-step walk through the commands you use most in
`specgate`, and many of the others. We build one real backend project — **Smart
Parking** — on top of the public demo pack
[`rsaglobaltech/parking-management-specops`](https://github.com/rsaglobaltech/parking-management-specops).

You do **not** need to understand the whole tool up front. Each step
explains the _concept_ first, then the command, then what you should see.

> If you have not installed the CLI globally, replace every `specgate` in
> this guide with `npx @rsaglobaltech/specgate@latest`.
>
> **This tutorial follows domain packs.** For work from a client's brief, see
> [From a client brief](from-a-brief.md) and the
> [From scratch](start/scratch-1-install.md) journey: `specgate propose
> --from-brief` turns the brief into requirements module by module. For work
> from a Jira ticket, see [From a Jira ticket](from-a-ticket.md). Everything
> from Step 3 on applies to all three.
>
> **The daily loop is four verbs**: `propose` opens a change, `apply` delivers
> one requirement through the gate, `status` says what is left, and `archive`
> closes the change once its code is done. `init` runs once; `check` is the
> same gate in CI. Steps 3–6 walk through all of them.

---

## Before anything else: the two places you will work

This is the single most important idea in the tool, and the one that trips
people up. There are **two separate folders** on your disk, and they are not
the same thing:

```text
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│  THE PACK REPO                      │     │  YOUR IMPLEMENTATION PROJECT        │
│  parking-management-specops/        │     │  smart-parking/                     │
│                                     │     │                                     │
│  • pack.yaml  (the domain model)    │     │  • spec.md                          │
│  • templates/ (Gherkin templates)   │     │  • features/**/*.feature            │
│                                     │ ──▶ │  • docs/specs/traceability.md       │
│  Reusable knowledge, versioned      │     │  • src/, test/  (the code YOU write)│
│  with git tags (v0.1.0, v0.2.0…).   │     │  • .specops.lock  ← the link        │
│  You only open this if you AUTHOR   │     │                                     │
│  packs.                             │     │  Where you spend 95% of your time.  │
└─────────────────────────────────────┘     └─────────────────────────────────────┘
        the SOURCE of specs                       the project that CONSUMES them
```

- The **pack repo** is a library of domain knowledge. Think of it like a
  package on npm — you usually just _consume_ a published version of it,
  you do not edit it.
- Your **implementation project** is the app you are building. It is a
  normal git repo with your real source code. `init` created it; `expand` /
  `specops add` copied rendered specs _into_ it; and `.specops.lock` (a file
  **inside your project**) remembers which pack and version it came from.

**The rule of thumb:** unless a step explicitly says "the pack repo", you
run the command **from inside your implementation project**
(`smart-parking/`). Every step below carries a 📍 badge so you are never in
doubt.

| You run it from…                                      | These commands                                                                                                                          |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 📍 your **implementation project** (`smart-parking/`) | `init`\* · `propose` · `apply` · `status` · `archive` · `check` · `specops add` · `specops diff` · `specops sync` · `specops remove` · `change` · `harness run` |
| 📦 the **pack repo** (`parking-management-specops/`)  | `pack init` · `pack lint` · `pack lint --graph` · `pack infer` · and "add a requirement as a pack author"                               |

\* `init` is run from the _parent_ directory — it _creates_ the project
folder. After that, you `cd` into it and stay there.

---

## Watch it run

Four real runs of this version of the CLI, recorded and checked against it at
every release: every refusal you see is still a refusal.

<div class="demo" data-demo>
<div class="demo__tabs" role="tablist" aria-label="Recordings">
<button class="demo__tab" role="tab" type="button" id="tab-brief" aria-controls="rec-brief" aria-selected="true"><span class="demo__tab-n">1</span>From a brief</button>
<button class="demo__tab" role="tab" type="button" id="tab-gate" aria-controls="rec-gate" aria-selected="false"><span class="demo__tab-n">2</span>The gate says no</button>
<button class="demo__tab" role="tab" type="button" id="tab-existing" aria-controls="rec-existing" aria-selected="false"><span class="demo__tab-n">3</span>A repository that already ships</button>
<button class="demo__tab" role="tab" type="button" id="tab-harness" aria-controls="rec-harness" aria-selected="false"><span class="demo__tab-n">4</span>The harness builds one</button>
</div>
<div class="demo__panel" role="tabpanel" id="rec-brief" aria-labelledby="tab-brief">
<p class="demo__lede">A four-sentence brief. The agent's draft invents a fee; the drafting checklist catches it, and the fee becomes a question for the client.</p>
<figure class="term" data-term-src="./assets/terminal-brief.json" data-term-lazy>
<figcaption class="term__bar">
<span class="term__dots" aria-hidden="true"></span>
<span class="term__title">courts — from a brief</span>
<span class="term__controls">
<button class="term__btn term__btn--speed" type="button" hidden aria-label="Playback speed">1×</button>
<button class="term__btn term__btn--toggle" type="button" hidden>Pause</button>
<button class="term__btn term__btn--skip" type="button" hidden>Show all</button>
<button class="term__btn term__btn--replay" type="button" hidden>Replay</button>
</span>
</figcaption>
<div class="term__progress" aria-hidden="true"></div>
<div class="term__screen" aria-hidden="true"></div>
<p class="term__caption" aria-hidden="true"></p>

<!-- specgate:terminal-brief:begin — generated; edit the source, not this block -->
<pre class="term__transcript"><code>~/courts $ cat docs/brief.md
---
product: Court bookings for a tennis club
surfaces: [api]
actors:
  - { name: Member, surfaces: [api] }
modules: [bookings]
---

# Brief

Members book a court for one hour. A court cannot be booked twice for
the same hour. Members can cancel a booking. Late cancellations may be charged.

~/courts $ specgate propose --from-brief bookings
  ◆ specgate · propose --from-brief bookings   docs/brief.md

  3 requirement(s) · 4 scenario(s)

  ✖  D6_unlisted_value  SCN-002 states &quot;201&quot;, which is not in the brief and not listed as an assumption for SCN-002 or REQ-002.
     fix: List it in assumptions.md with SCN-002 (or REQ-002) in its row, or use the value the brief gives.
  ✖  D6_unlisted_value  SCN-004 states &quot;court already booked&quot;, which is not in the brief and not listed as an assumption for SCN-004 or REQ-003.
     fix: List it in assumptions.md with SCN-004 (or REQ-003) in its row, or use the value the brief gives.
  ✖  D6_unlisted_value  SCN-004 states &quot;409&quot;, which is not in the brief and not listed as an assumption for SCN-004 or REQ-003.
     fix: List it in assumptions.md with SCN-004 (or REQ-003) in its row, or use the value the brief gives.
  ✖  D6_unlisted_value  SCN-005 states &quot;204&quot;, which is not in the brief and not listed as an assumption for SCN-005 or REQ-004.
     fix: List it in assumptions.md with SCN-005 (or REQ-004) in its row, or use the value the brief gives.
  ✖  D6_unlisted_value  SCN-005 states &quot;5&quot;, which is not in the brief and not listed as an assumption for SCN-005 or REQ-004.
     fix: List it in assumptions.md with SCN-005 (or REQ-004) in its row, or use the value the brief gives.

  ✖  5 finding(s) to fix — each says how; DRAFTING.md has the formats

  What now ───────────────────────────────────────────────
… 2 more lines

~/courts $ git diff -U0 docs/specs/changes/draft-bookings/specs | grep -E '^[-+]' | grep -vE '^(---|[+]{3}) '
-&lt;!-- specgate:trace actor=Member kind=functional uc=UC-003 --&gt;
+&lt;!-- specgate:trace actor=Member kind=functional uc=UC-003 status=&quot;Needs Clarification&quot; --&gt;
-fee of 5 euros when they cancel less than 24 hours before.
+late cancellation the fee the club decides (Q1).
-- THEN the response is 204 and a fee of 5 euros is charged
+- THEN the response is 204 and the late-cancellation fee is charged

~/courts $ cat docs/specs/changes/draft-bookings/questions.md
# Open questions

| # | Question | Blocks | Options seen |
|---|---|---|---|
| Q1 | How much is a late cancellation, and how late is late? | REQ-004 | A flat fee · the full hour · nothing in the first season |

~/courts $ specgate propose --from-brief bookings
  ◆ specgate · propose --from-brief bookings   docs/brief.md

  3 requirement(s) · 4 scenario(s)

  ✔  Ready to review

  What now ───────────────────────────────────────────────
   1  Read docs/specs/changes/draft-bookings/specs/ with whoever knows the business
   2  Answer what you can in docs/specs/changes/draft-bookings/questions.md
   3  ➜ specgate change approve draft-bookings   you, at your terminal, once it reads right — apply waits for it
… 2 more lines

~/courts $ specgate status
  ◆ specgate · status   courts

  Requirements  ░░░░░░░░░░░░░░░░░░░░  0 of 3 done

  To do ──────────────────────────────────────────────────
    ○ REQ-002  A member books a court for one hour           a test and code
    ○ REQ-003  A court is never booked twice for the same …  a test and code

  ·  REQ-001 Preserve existing behaviour: your test suite holds it on every check.
     To close it, name REQ-001 in a test that starts the product.

  Waiting for an answer ──────────────────────────────────
    ○ REQ-004  A member cancels a booking  an answer to Q1
    Questions: Q1 (docs/specs/changes/draft-bookings/questions.md)

  Brief         ████████████████████  1 of 1 module(s) drafted   docs/brief.md
… 4 more lines
</code></pre>
<!-- specgate:terminal-brief:end -->
</figure>
</div>
<div class="demo__panel" role="tabpanel" id="rec-gate" aria-labelledby="tab-gate">
<p class="demo__lede">Calling a requirement done before it has a test, and closing one that is still waiting for the client. Both refused.</p>
<figure class="term" data-term-src="./assets/terminal-gate.json" data-term-lazy>
<figcaption class="term__bar">
<span class="term__dots" aria-hidden="true"></span>
<span class="term__title">courts — the gate</span>
<span class="term__controls">
<button class="term__btn term__btn--speed" type="button" hidden aria-label="Playback speed">1×</button>
<button class="term__btn term__btn--toggle" type="button" hidden>Pause</button>
<button class="term__btn term__btn--skip" type="button" hidden>Show all</button>
<button class="term__btn term__btn--replay" type="button" hidden>Replay</button>
</span>
</figcaption>
<div class="term__progress" aria-hidden="true"></div>
<div class="term__screen" aria-hidden="true"></div>
<p class="term__caption" aria-hidden="true"></p>

<!-- specgate:terminal-gate:begin — generated; edit the source, not this block -->
<pre class="term__transcript"><code>~/courts $ specgate change approve draft-bookings
  ◆ specgate · change approve   draft-bookings

  ✔  draft-bookings approved on 2026-01-01 — discover.

    + features/bookings/REQ-002.feature   its scenarios, to run before any code
    + features/bookings/REQ-003.feature   its scenarios, to run before any code
    + features/bookings/REQ-004.feature   its scenarios, to run before any code

~/courts $ specgate apply REQ-002
  ◆ specgate · apply REQ-002


  ✖  REQ-002  REQ-002 has no test that names it yet (TDD-1).  [apply_no_test]
     fix: write a test that names REQ-002 (and its scenario SCN-002), then run specgate apply REQ-002

~/courts $ cat test/bookings.test.js
const test = require(&quot;node:test&quot;);
const assert = require(&quot;node:assert&quot;);
const { book, list } = require(&quot;../src/bookings&quot;);

test(&quot;REQ-002 SCN-002: booking a free court lasts one hour&quot;, () =&gt; {
  assert.deepEqual(book(&quot;ana&quot;, &quot;centre&quot;, &quot;mon-18&quot;), { status: 201, minutes: 60 });
});

test(&quot;REQ-002 SCN-003: a member sees their bookings&quot;, () =&gt; {
  assert.equal(list(&quot;ana&quot;).length, 1);
});

~/courts $ specgate apply REQ-002
  ◆ specgate · apply REQ-002

  ✔  Specification   the gate, for REQ-002
  ✔  Tests           node --test

  ✔  REQ-002 → Implemented (1 row updated)
… 5 more lines

~/courts $ specgate apply REQ-004
  ◆ specgate · apply REQ-004


  ✖  REQ-004  not marked Implemented: REQ-004 is waiting for an answer (Needs Clarification).  [done_needs_clarification]
     fix: Answer the question that blocks it in its change's questions.md, remove `status=&quot;Needs Clarification&quot;` from its `specgate:trace`, write its test, then run `specgate apply`.

~/courts $ specgate archive draft-bookings
  ✖  draft-bookings  Change 'draft-bookings' has 2 requirement(s) not delivered yet: REQ-003, REQ-004.  [archive_requirements_pending]
     fix: specgate apply REQ-003

~/courts $ specgate check
  ◆ specgate · check   courts

  ·  Policy         .specgate/gate.yaml (standard): coverage warning, use_cases warning, scope warning, controls weakened
  ↻  docs/specs/actors.md regenerated from its sources
  ·  docs/specs/glossary.md does not define Member — archive adds them as rows to fill
  ·  Ids            not compared with a base — this is main, the base branch: nothing to compare with
  ✔  Specification   validate --strict
  ✔  Tests           the whole suite cached — passed before on the same code (--no-cache runs it)
  ·  Architecture    not checked — specgate config set arch_cmd &quot;&lt;command&gt;&quot;

  ✔  Gate passed — the specification and `node --test`
</code></pre>
<!-- specgate:terminal-gate:end -->
</figure>
</div>
<div class="demo__panel" role="tabpanel" id="rec-existing" aria-labelledby="tab-existing">
<p class="demo__lede">A Node repository with code, tests and history and no specification. Specgate adopts it without touching a source file, your agent drafts one module into requirements that cite their source, and the gate is green the same day.</p>
<figure class="term" data-term-src="./assets/terminal-existing.json" data-term-lazy>
<figcaption class="term__bar">
<span class="term__dots" aria-hidden="true"></span>
<span class="term__title">invoices — an existing repository</span>
<span class="term__controls">
<button class="term__btn term__btn--speed" type="button" hidden aria-label="Playback speed">1×</button>
<button class="term__btn term__btn--toggle" type="button" hidden>Pause</button>
<button class="term__btn term__btn--skip" type="button" hidden>Show all</button>
<button class="term__btn term__btn--replay" type="button" hidden>Replay</button>
</span>
</figcaption>
<div class="term__progress" aria-hidden="true"></div>
<div class="term__screen" aria-hidden="true"></div>
<p class="term__caption" aria-hidden="true"></p>

<!-- specgate:terminal-existing:begin — generated; edit the source, not this block -->
<pre class="term__transcript"><code>~/invoices $ git log --oneline
c5da000 invoices 1.4: refunds

~/invoices $ specgate init
  ◆ specgate · init

  ℹ  Existing code found (package.json) — adopting this repository in place. Nothing in your code is touched.
  ℹ  To scaffold a separate new project instead: specgate init --new

  Stack detection: package.json ──────────────────────────
    · Project: invoices
    · Stack: Node.js
    · Test command: npm test
    + spec.md
    + features/adoption/baseline.feature
    + docs/specs/traceability.md
    + docs/specs/adr/README.md
    + docs/specs/glossary.md
… 34 more lines

~/invoices $ git status --short
?? .gitattributes
?? .github/
?? .specgate/
?? AGENTS.md
?? README.md
?? docs/
?? features/
?? harness.config.yaml
?? spec.md

~/invoices $ specgate reverse --modules
  ◆ specgate · reverse --modules   invoices

  src/billing                      node     1 file(s)
  src/notify                       node     1 file(s)

  Next ───────────────────────────────────────────────────
  ➜  specgate reverse &lt;module&gt;
     one module per run, reviewed before the next

~/invoices $ specgate reverse src/billing --agent &quot;reverse-agent {prompt_file}&quot;
  ◆ specgate · reverse   src/billing

  ℹ  The agent is reading 1 file(s) of src/billing…
  ✔  2 requirement(s) drafted into docs/specs/changes/reverse-billing, every one Draft.
  ℹ  1 behaviour(s) that may be defects — asked in docs/specs/changes/reverse-billing/questions.md.

  Next ───────────────────────────────────────────────────
  ➜  specgate change validate reverse-billing
     after you review each requirement against its source=

~/invoices $ cat docs/specs/changes/reverse-billing/questions.md
# Questions — reverse-billing

| # | Question | Blocks | Options seen | Answer | Status |
|---|---|---|---|---|---|
| Q1 | The code does this: The system truncates a refund to two decimals. (src/billing/invoice.js:14). Is it a rule to keep, or a defect? Truncating rounds every refund down, by up to a cent: it reads like a defect, not a rule. |  |  |  | open |

~/invoices $ specgate check
  ◆ specgate · check   invoices

  ·  Policy         .specgate/gate.yaml (standard): coverage warning, use_cases warning, scope warning, controls weakened
  ·  Ids            not compared with a base — this is main, the base branch: nothing to compare with
  ▲  Change reverse-billing cannot be approved yet: Question Q1 blocks no requirement.  [change_not_approvable]
     fix: specgate change validate reverse-billing
  ✔  Specification   validate --strict
  ✔  Tests           npm test
  ·  Architecture    not checked — specgate config set arch_cmd &quot;&lt;command&gt;&quot;

  ✔  Gate passed — the specification and `npm test`
</code></pre>
<!-- specgate:terminal-existing:end -->
</figure>
</div>
<div class="demo__panel" role="tabpanel" id="rec-harness" aria-labelledby="tab-harness">
<p class="demo__lede">A project generated from a seven-line config, its queue, then the harness hands one requirement to an agent in its own git worktree — and keeps it only because the gate passed.</p>
<figure class="term" data-term-src="./assets/terminal-demo.json" data-term-lazy>
<figcaption class="term__bar">
<span class="term__dots" aria-hidden="true"></span>
<span class="term__title">smart-parking — the harness</span>
<span class="term__controls">
<button class="term__btn term__btn--speed" type="button" hidden aria-label="Playback speed">1×</button>
<button class="term__btn term__btn--toggle" type="button" hidden>Pause</button>
<button class="term__btn term__btn--skip" type="button" hidden>Show all</button>
<button class="term__btn term__btn--replay" type="button" hidden>Replay</button>
</span>
</figcaption>
<div class="term__progress" aria-hidden="true"></div>
<div class="term__screen" aria-hidden="true"></div>
<p class="term__caption" aria-hidden="true"></p>

<!-- specgate:terminal:begin — generated; edit the source, not this block -->
<pre class="term__transcript"><code>~ $ cat smart-parking.yaml
PROJECT_NAME: Smart Parking
PROJECT_SLUG: smart-parking
PROJECT_TYPE: backend
DOMAIN: parking operations
STACK: Node 20, Express, PostgreSQL
API_STYLE: REST with DTO boundaries
TESTING: node:test

~ $ specgate init --config ./smart-parking.yaml --out . --no-git
  ◆ specgate · init

  ℹ  🧩 Rendering base template
  ℹ  🛠️ Applying project type template: backend
  ℹ  🧩 No optional modules selected. Generating base + project-type features only.
  ℹ  🚦 Policy: .specgate/gate.yaml — the standard preset; edit a rule to change what fails
  ℹ  🚦 CI: .github/workflows/spec-gate.yml — the spec gate; `specgate ci status` says what it checks

  Summary ────────────────────────────────────────────────
    · Project: Smart Parking
    · Slug: smart-parking
    · Type: backend
    · Domain: parking operations
    · Output: ~/smart-parking
… 8 more lines

~/smart-parking $ specgate plan
  ◆ specgate · plan

  Requirements  ░░░░░░░░░░░░░░░░░░░░  0 of 1 done

  Needs Test Artifact (TDD) ──────────────────────────────
    REQ-000   SCN-000
      ✔ feature `features/core/health.feature`
      ○ code    `API /health, smoke test`

~/smart-parking $ cat harness.config.yaml
harness_version: 1
agent: 'specgate-stub-agent {prompt_file}'
test_cmd: 'node --test test/*.test.js'
max_attempts: 1

~/smart-parking $ specgate harness run --req REQ-000
  ◇  the agent inherits 3 variable(s) that look like secrets: GIT_AUTHOR_DATE, GIT_AUTHOR_EMAIL, GIT_AUTHOR_NAME — agent_env: in harness.config.yaml chooses what it gets

  ◆ specgate · harness run   1 requirement(s) from HEAD

  ◇  REQ-000   attempt 1/1
  ◇  REQ-000   started validate --strict
  ◇  REQ-000   passed validate --strict in 1.2 s
  ◇  REQ-000   started test command
  ◇  REQ-000   passed test command in 1.2 s

  Harness report ─────────────────────────────────────────
  ✔  REQ-000   pass      1 attempt   → harness/REQ-000

  ████████████████████  1 of 1 passed   1 passed · 0 failed · 0 skipped
… 5 more lines

~/smart-parking $ git diff --stat main harness/REQ-000
 .../REQ-000-2026-01-01T00-00-00-000Z-attempt-1-agent.md | 97 +++++++++++++++++++++++++
 docs/specs/traceability.md                              |  2 +-
 spec.md                                                 |  2 +-
 src/health.js                                           |  9 +++
 test/health.test.js                                     | 11 +++
 5 files changed, 119 insertions(+), 2 deletions(-)

~/smart-parking $ git switch -q harness/REQ-000 &amp;&amp; node --test test/*.test.js
✔ REQ-000 SCN-000: GET /health reports the service as UP (12ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1.234

~/smart-parking $ specgate validate .
  ◆ specgate · validate   smart-parking

  ▲  The scenarios are not executable yet: no feature runner is required by this project's gate.
  ✔  Validation passed
     · Features detected: 1
     · Base SDD structure: complete
     · Traceability mode: rich

… 1 more lines
</code></pre>
<!-- specgate:terminal:end -->
</figure>
</div>
</div>
<p class="term__meta">
Recorded from <strong>v1.12.1</strong>. <a href="./reverse.html">An existing repository →</a> <a href="./tutorial.html">The harness run, explained →</a>
</p>

---

## Table of contents

1. [Prerequisites](#1-prerequisites)
2. [Step 1 — Scaffold the project (`init`)](#2-step-1-scaffold-the-project-init)
3. [Step 2 — Apply the domain pack (`specops add`)](#3-step-2-apply-the-domain-pack-specops-add)
4. [Step 3 — Run the gate (`check`)](#4-step-3-run-the-gate-check)
5. [Step 4 — See what is left to build (`status`)](#5-step-4-see-what-is-left-to-build-status)
6. [Step 5 — Implement a requirement and deliver it (`apply`)](#6-step-5-implement-a-requirement-and-deliver-it-apply)
7. [Step 6 — Add a NEW requirement (`propose` · `archive`)](#7-step-6-add-a-new-requirement-propose-archive)
8. [Step 7 — Upgrade the pack version (`specops diff` + `specops sync`)](#8-step-7-upgrade-the-pack-version-specops-diff-specops-sync)
9. [Step 8 — Remove a pack (`specops remove`)](#9-step-8-remove-a-pack-specops-remove)
10. [Step 9 — Author your own pack (`pack init` · `lint` · `--graph` · `infer`)](#10-step-9-author-your-own-pack)
11. [Step 10 — Add a NEW requirement (as a pack author)](#11-step-10-add-a-new-requirement-as-a-pack-author)
12. [Step 11 — Change a requirement that already shipped (`propose`)](#12-step-11-change-a-requirement-that-already-shipped-propose)
13. [Step 12 — Automate delivery with the harness (`harness run`)](#13-step-12-automate-delivery-with-the-harness-harness-run)
14. [Step 13 — Companion tooling (MCP · agents)](#14-step-13-companion-tooling)
15. [Command cheat-sheet](#15-command-cheat-sheet)

---

## 1. Prerequisites

- **Node.js ≥ 22** and **git** on your `PATH`.
- Network access the first time you run `specops add` — it clones the pack
  repo into a per-user cache (`~/.cache/specgate/packs/…`). After that it is
  offline.

Optionally install the CLI globally so `specgate` works everywhere:

```bash
npm install -g @rsaglobaltech/specgate@latest
specgate --version          # 1.12.1
specgate --help             # the six you start with: init; propose, apply, status, archive; check
specgate --help --all       # the whole surface
```

---

## 2. Step 1 — Scaffold the project (`init`)

> 📍 **Run from:** the **parent** directory (e.g. `~/sandbox`). `init`
> _creates_ `smart-parking/` for you.

### Concept

`init` does not write any business logic. It creates an **empty-but-valid
spec-driven project**: the folders, the requirements document, and the
traceability matrix — the skeleton everything else fills in. It is the
`git init` of spec-driven development.

You describe the project in a small **config file**. It can be a YAML
mapping (`.yaml` / `.yml`) or the legacy `KEY="value"` format (`.config`);
`init` picks the parser from the file extension. We use YAML here.

### Do it

```bash
mkdir -p ~/sandbox && cd ~/sandbox

cat > smart-parking.yaml <<'EOF'
# Required
PROJECT_NAME: Smart Parking
PROJECT_SLUG: smart-parking
PROJECT_TYPE: backend # backend | frontend | mobile
DOMAIN: parking operations
STACK: Quarkus 3.x, Java 21, PostgreSQL, RESTEasy Reactive, Maven
API_STYLE: REST with DTO boundaries
TESTING: JUnit 5, Testcontainers, Cucumber

# Optional
LANG: en
MODULES: "" # e.g. auth,billing
EOF

specgate init --config ./smart-parking.yaml --out .
cd smart-parking          # ← from here on, you stay inside the project
```

**Flags:** `--force` (overwrite an existing folder), `--dry-run` (print
what it would do, write nothing), `--no-git` (skip `git init`).

### What you should see

```text
smart-parking/
├── spec.md                  # the requirements document — prose
├── AGENTS.md              # stack guardrails for AI agents
├── README.md
├── features/                # Gherkin scenarios will live here
└── docs/specs/
    ├── traceability.md       # the requirement ↔ code matrix — the spine
    └── adr/
```

The scaffold ships with one requirement, `REQ-000 — The service reports its
own health`, so the project is already valid; `--no-sample-req` leaves it out.
`docs/specs/traceability.md` is **generated** from `spec.md`, the scenario
tags and your tests — nobody edits it, and `specgate matrix` regenerates it.
Now we give the project a real domain.

---

## 3. Step 2 — Apply the domain pack (`specops add`)

> 📍 **Run from:** inside your project — `smart-parking/`.

### Concept

A **domain pack** is reusable, versioned domain knowledge: requirements,
use cases, commands, aggregates, events, and the Gherkin scenarios that pin
them down. It lives in its own repo (here:
`parking-management-specops`), tagged with versions like `v0.1.0`.

`specops add` is the **npm-install of spec-driven development**. It:

1. clones the pack repo (at the version you pin),
2. **renders the pack's templates into your project** — this is the arrow
   in the diagram at the top: knowledge flows _from_ the pack repo _into_
   `smart-parking/`,
3. writes a **`.specops.lock`** file in your project that remembers the
   repo, version, commit and variables — so you never retype them.

You are not editing the pack. You are pulling a snapshot of it into your
project.

### Do it

```bash
specgate specops add \
  --pack-repo https://github.com/rsaglobaltech/parking-management-specops.git \
  --pack-version v0.1.0 \
  --pack backend \
  --var PROJECT_NAME="Smart Parking" \
  --var PROJECT_SLUG=smart-parking \
  --var DOMAIN="parking operations"
```

### What you should see — all of this lands **inside `smart-parking/`**

- New `.feature` files under `features/` (vehicle entry, capacity
  threshold, billing, overstay, receipts…).
- One generated row per scenario in `docs/specs/traceability.md`.
- Rich domain docs: `docs/specs/{use-cases,aggregates,commands,events,domain-model}.md`.
- **`.specops.lock`** — the link back to the pack. Records repo, version,
  resolved commit, and your `--var` values.
- **`.specops/baseline/…`** — a verbatim copy of exactly what the pack
  rendered. This is the "known-good ancestor" that makes a later
  `specops sync` able to merge safely instead of clobbering your edits.

> ✅ **Commit `.specops.lock` and `.specops/` to git.** A teammate who
> clones your project needs both for `specops sync` to work.

**Useful flags:** `--dry-run`, `--cache-dir <path>`, `--pack-root <path>`
(point at a local pack folder instead of a git URL — handy offline or for
testing).

> **`expand` is the low-level version of this.** `specops add` is the
> friendly wrapper; `expand` does the same rendering with more explicit
> flags and no lockfile bookkeeping. Use `specops add` day to day.

---

## 4. Step 3 — Run the gate (`check`)

> 📍 **Run from:** inside your project — `smart-parking/`.

### Concept

`check` is the **gate**: the one command that says whether the project is
honest. It runs `validate --strict` — required files, every `.feature`
claimed by a requirement, scenarios tagged `@REQ-NNN @SCN-NNN`, valid
statuses, Gherkin that parses, and no requirement past `Draft` without a test
that names it — and then **your own test suite**. This is what CI runs, and
it is the same command you run locally.

Tell it once how to run your tests. `init` wrote no build — no `pom.xml`,
no `mvnw` — so create your Quarkus/Maven project in `smart-parking/` first
(code.quarkus.io, or your own), then set **your build's** test command:

```bash
specgate config set test_cmd "./mvnw -B verify"   # your build's: mvn -B test, npm test, pytest…
```

```text
  ✔  test_cmd = ./mvnw -B verify
     harness.config.yaml
     `check` and `apply` now run it.
```

### Do it

```bash
specgate check
```

Right after `specops add` it passes: every pack requirement is still
`Draft`, and a Draft requirement owes nothing yet. Without a test command it
still passes, and says so — *"this checked the specification, not the
code"* — because a gate that never ran your tests should not claim it did.

**The rule that matters most** is `[TDD-1]`: a requirement whose status has
left `Draft` must have a test that **mentions its id**. That mention is the
whole link — there is nothing to register. `[TDD-2]` (a row with no scenario)
and `[TDD-3]` (a `REQ-NNN` in `spec.md` with no row) catch the rest.

Put `specgate check` in CI with `specgate ci init`.

---

## 5. Step 4 — See what is left to build (`status`)

> 📍 **Run from:** inside your project — `smart-parking/`.

### Concept

After `specops add`, your project has scenarios but no code. `status`
answers **"what do I do next?"** — requirement by requirement, what each one
still needs, and the single next command to run.

### Do it

```bash
specgate status
```

```text
  ◆ specgate · status   smart-parking

  Requirements  ░░░░░░░░░░░░░░░░░░░░  0 of 6 done

  To do ──────────────────────────────────────────────────
    ○ REQ-000  Health baseline              its test
    ○ REQ-001  Monitor Capacity Threshold   a test and code
    ○ REQ-002  Register Vehicle Entry       a test and code
    ○ REQ-003  Calculate Parking Fee        a test and code
    ○ REQ-004  Detect Overstay              a test and code
    ○ REQ-005  Send Payment Receipt         a test and code

  Next ───────────────────────────────────────────────────
  ➜  specgate apply REQ-000
     once a test mentions REQ-000 — that mention is the link; apply checks first
```

(Output trimmed; the layout is the CLI's.) Start every day with it; you never
have to remember which command applies. Requirements of a change that is still
open are listed too — they count while the change is in flight.

> **Before a change exists**, `specgate explore "<question>"` prints a brief of
> the project's state to think through with a person or an agent; it writes
> nothing. See the [command reference](commands.md#starting-a-project).

### Machine-readable mode

```bash
specgate plan --json
```

`plan` is the detailed view behind `status` for the requirements already in
the specification — an open change's requirements are listed by `status`, not
by `plan`, until the change is archived. Per requirement, whether its
feature, test and code exist, in a bucket (`NEEDS_FEATURE`,
`NEEDS_EVERYTHING`, `NEEDS_TEST`, `NEEDS_IMPLEMENTATION`,
`NEEDS_STATUS_UPDATE`, `DONE`). Its JSON is the task queue the harness
consumes in Step 12, and what an agent reads to know what to work on.

---

## 6. Step 5 — Implement a requirement and deliver it (`apply`)

> 📍 **Run from:** inside your project — `smart-parking/`.

### Concept

The loop for every requirement is the same four moves:

1. **Read** the requirement in `spec.md` and its `.feature` file — the
   executable spec, the source of truth for behaviour.
2. **Write the test first**, and **name the requirement in it** —
   `REQ-001` in the test name or a comment. That mention is the link. Name
   each of its scenarios (`SCN-001`) too: `apply` refuses while one has no test.
3. **Write the production code** until the test passes.
4. **Deliver it** with `apply`, which runs the gate first.

### Do it

`apply` refuses while no test names the requirement:

```bash
specgate apply REQ-001
```

```text
  ◆ specgate · apply REQ-001

  ✖  REQ-001  REQ-001 has no test that names it yet (TDD-1).  [apply_no_test]
     fix: write a test that names REQ-001 (and its scenario SCN-001), then run specgate apply REQ-001
```

Write the test, naming the requirement and its scenario:

```java
// REQ-001 SCN-001: operators are alerted at the capacity threshold
@Test void alertsAtNinetyPercentOccupancy() { … }
```

…then the code, until your suite passes, and run it again:

```bash
specgate apply REQ-001
```

```text
  ✔  Specification   the gate, for REQ-001
  ✔  Tests           ./mvnw -B verify

  ✔  REQ-001 → Implemented (1 row updated)
```

`apply` runs the gate — the specification **and** your `test_cmd` — and marks
the requirement `Implemented` only if it passes; when the gate fails it writes
nothing. Without an id it takes the next requirement `status` names.
`--status Verified` (or `Released`) targets a later state; `apply REQ-001
REQ-002 …` delivers several with one run of the suite; `--no-check` skips the
gate, and says so.

---

## 7. Step 6 — Add a NEW requirement (`propose` · `archive`)

> 📍 **Run from:** inside your project — `smart-parking/`. You do **not**
> touch the pack repo here.

### Concept

The pack covers parking operations in general, but **your** project needs
something extra — say, _"operators can reserve a parking spot in advance."_
You add it **locally, in your project**. It is yours, not the pack's.

New work arrives as a **change**: a folder under `docs/specs/changes/` with
its discovery notes, a design, a task list and a *delta* — the requirements it adds, with their
scenarios. The change stays open while you build it, and its requirements
already count: `status` lists them, `apply` delivers them. When every one is
`Implemented`, `archive` merges the delta into the specification. **A change
is archived when its code is done** — spec and code land in the same pull
request.

### Do it

```bash
specgate propose add-reservations --capability reservations
```

```text
  ✔  Change add-reservations created · lite · REQ ids REQ-006…REQ-008 reserved

    + docs/specs/changes/add-reservations/change.yaml
    + docs/specs/changes/add-reservations/discover.md
    + docs/specs/changes/add-reservations/design.md
    + docs/specs/changes/add-reservations/tasks.md
    + docs/specs/changes/add-reservations/specs/reservations/spec.md

  Next ───────────────────────────────────────────────────
  ➜  specgate change approve add-reservations
     a person, once the delta is written — what it leaves open is a question, and no code before
```

The reserved range means two changes in flight never hand out the same
`REQ-NNN`. Any id inside it will do; this one takes `REQ-007`, because the
pack's next version (Step 7) adds a `REQ-006` of its own. Write the delta in
`docs/specs/changes/add-reservations/specs/reservations/spec.md` —
`specgate change instructions specs` prints the template and the rules:

```markdown
# Delta — reservations

## ADDED Requirements

### Requirement: REQ-007 — Reserve a spot in advance

The system SHALL let an operator reserve a free spot for a future window.

#### Scenario: Reserving an available spot

- GIVEN spot "A-12" is free between "09:00" and "11:00"
- WHEN an operator reserves spot "A-12" for that window
- THEN spot "A-12" is marked "Reserved" for that window

<!-- specgate:trace kind=functional actor=Operator -->
```

Steps are plain `- GIVEN` bullets, and the body needs `SHALL`, `MUST`,
`SHOULD` or `MAY`. The trace comment's `kind=` (functional, non-functional or
business-rule) is required: without it `change validate` reports
`change_not_approvable` and `change approve` refuses the change. `actor=`
names who uses the requirement; `change instructions specs` asks for it too,
and the use-case views group requirements by it. `specgate status` now lists
`REQ-007` with *a test and code* to go. `archive` refuses while it is pending:

```text
  ✖  add-reservations  Change 'add-reservations' has 1 requirement(s) not delivered yet: REQ-007.  [archive_requirements_pending]
     fix: specgate apply REQ-007
```

`apply` also waits for a person: it refuses a requirement of a change nobody
approved (`change_not_approved`). Read the delta, then approve the change
yourself, in your terminal. Approving refuses a session with no
terminal, as an agent's is (`approve_needs_person`).

```bash
specgate change approve add-reservations
```

Approving also writes the scenarios to
`features/reservations/REQ-007.feature`, so they exist before any code. The
approval seals each requirement by its hash; edit one afterwards and the
gate fails (`approved_requirement_changed`) until you approve it again.

So do what Step 5 did — a test that names `REQ-007`, the code — then deliver
it and close the change:

```bash
specgate apply REQ-007
specgate archive add-reservations
```

```text
  ✔  REQ-007 → Implemented (1 row updated)

  Next ───────────────────────────────────────────────────
  ➜  specgate archive add-reservations
     every requirement of add-reservations is delivered

  ✔  Archived as 2026-10-19-add-reservations

    Specs         1 added · 0 modified · 0 removed
    Traceability  1 row(s) added · 0 updated · 0 removed
    Features      0 materialised
```

Archiving writes the requirement into `docs/specs/capabilities/reservations/`,
its matrix row, and files the change under `docs/specs/changes/archive/<date>-<id>/`;
the feature file is already there from the approval, so `Features` says 0. Tick
`tasks.md` as you go; once every requirement passed the gate, an unticked task
is a warning, not a refusal. `--force` never skips the requirement check.

> **One requirement, no change folder?** `specgate new "<title>"` still writes
> a draft `## REQ-NNN` straight into `spec.md`, with a scenario of
> `<placeholders>` under `features/` — the quick path for a project that keeps
> everything in `spec.md`. Rewrite the placeholders, then `apply` as above.
>
> **A whole new module, not one requirement?** Write it down in
> `docs/brief.md` and let `specgate propose --from-brief` turn it into a draft
> change, module by module — see [Write the brief](start/write-the-brief.md).
> A draft follows the same path: reviewed, applied, then archived.
>
> **Watch the ids when you upgrade the pack.** `propose` reserves the next
> free ids, and a later pack version can add the same one. Had this change
> kept `REQ-006`, Step 7's `sync` would stop: both versions write a
> `REQ-006` row in `docs/specs/traceability.md`, so sync reports it as the
> conflicting file (`CONFLICT (markers written)`) and exits non-zero. Keep
> both rows and `check` fails with `Duplicate Requirement ID in
> traceability.md: REQ-006`. Read the diff before syncing, and give your local
> requirement a free id first if the pack claims its id.

---

## 8. Step 7 — Upgrade the pack version (`specops diff` + `specops sync`)

> 📍 **Run from:** inside your project — `smart-parking/`.
>
> ⚠️ **This is the step people get wrong.** `diff` and `sync` run **from
> your implementation project**, _not_ from the pack repo. The pack repo is
> just the source. `diff`/`sync` reconcile **your project** against a newer
> pack version, using the `.specops.lock` that lives inside your project.
> You never `cd` into `parking-management-specops` for this.

### Concept

Time passes. The pack maintainers publish a new git tag — say `v0.2.0` —
with new scenarios and fixes. You decide _when_ to adopt it. Two commands:

- **`specops diff`** — _preview_. Renders the pack at the new version into a
  throwaway temp folder and shows you what would change. Writes nothing.
- **`specops sync`** — _apply_. Re-renders the pack and **three-way merges**
  the result into your project, preserving your local edits.

### 8.1 Preview the change — `specops diff`

```bash
# still inside smart-parking/
specgate specops diff --pack-version v0.2.0 \
  --var STACK="Quarkus 3.x, Java 21" --var API_STYLE="REST with DTO boundaries" \
  --var TESTING="JUnit 5, Cucumber" --var LANG=en
```

```text
── backend @ v0.2.0 (current: v0.1.0) ──
  + features/waitlist/capacity_waitlist.feature
  ~ AI_RULES.md
  ~ docs/specs/commands.md
  ~ docs/specs/domain-model.md
  ~ docs/specs/events.md
  ~ docs/specs/traceability.md
  ~ docs/specs/use-cases.md

  1 added · 6 modified · 7 unchanged
```

`+` is a new file, `~` is a modified one. Nothing is written. `--json` emits
the same data for tooling.

**Why the `--var`s?** `v0.2.0` of this pack requires four variables `v0.1.0`
did not. Without them `diff` and `sync` stop with
`Missing required variable 'STACK'. Provide it using --var STACK=...`. Pass
them once; `sync` writes them back to `.specops.lock`.

### 8.2 Apply it — `specops sync`

```bash
specgate specops sync --pack-version v0.2.0 \
  --var STACK="Quarkus 3.x, Java 21" --var API_STYLE="REST with DTO boundaries" \
  --var TESTING="JUnit 5, Cucumber" --var LANG=en
```

`sync` re-renders the pack and, for every file, compares **three versions**:

- **base** — what the pack rendered last time (kept in `.specops/baseline/`),
- **local** — what is in your project now (you may have hand-edited it),
- **incoming** — what the pack renders at the new version.

From that it picks a per-file outcome:

| Outcome     | Meaning                                                                 |
| ----------- | ----------------------------------------------------------------------- |
| `added`     | new file from the pack — written                                        |
| `unchanged` | identical already — nothing to do                                       |
| `updated`   | you never touched it → take the pack's new version                      |
| `kept`      | the pack did **not** change it but you did → **your edit is preserved** |
| `merged`    | both changed, different lines → merged cleanly                          |
| `CONFLICT`  | both changed the **same** lines → git-style `<<<<<<<` markers written   |

`sync` **exits non-zero** if any file is left in `CONFLICT`, so CI notices.
Resolve the markers by hand, then re-run.

**Flags:** `--dry-run` (preview, write nothing), `--force` (pack always
wins — discard local edits), `--abort-on-conflict` (leave conflicting files
untouched instead of writing markers), `--pack <id>` (sync just one pack).

### 8.3 After a sync

```bash
specgate status                      # new REQs from the pack now show as pending
specgate check
git add .specops.lock .specops/ docs/ features/
git commit -m "chore: sync parking pack to v0.2.0"
```

> **Read `status` after a sync.** A requirement you had closed can come back
> as *Ready to close* when the sync rewrote its files — run `specgate apply`
> for it again; its test is still there, so the gate passes.

> Running `specgate specops sync` **without** `--pack-version` just re-renders
> everything at the versions already pinned in `.specops.lock` — handy
> after a fresh clone, or to regenerate a file someone deleted.

---

## 9. Step 8 — Remove a pack (`specops remove`)

> 📍 **Run from:** inside your project — `smart-parking/`.

```bash
specgate specops remove backend
```

`remove` drops the pack's entry from `.specops.lock`. It deliberately does
**not** delete the generated files — you may have hand-edited tests that
point at them. Review with `git status` and delete what you no longer want
by hand. `--dry-run` shows what would be removed.

---

## 10. Step 9 — Author your own pack

> 📦 **Run from:** the **pack repo** — a folder for _your_ pack (e.g.
> `~/sandbox/domain-packs/…`), **not** your implementation project. This is
> the one place in the tutorial where you leave `smart-parking/`.

### Concept

So far you have _consumed_ a pack. Eventually you will want to package
**your own** domain knowledge so other projects (or your future self) can
`specops add` it. Four commands cover the authoring lifecycle.

### 10.1 Scaffold — `pack init`

```bash
cd ~/sandbox
specgate pack init --out ./domain-packs --name "Reservations Backend" --type backend
# flavours: backend · frontend · mobile · contracts
```

Writes `./domain-packs/reservations-backend/backend/pack.yaml` plus a
`templates/` folder: the pack id is the slug of `--name`, then `--type` —
`reservations-backend/backend`, the id every `--pack` below uses.

### 10.2 Lint — `pack lint`

`pack lint` validates a pack beyond its JSON Schema: unique IDs,
cross-reference integrity, and **scenario quality**.

```bash
specgate pack lint --pack-root ./domain-packs --pack reservations-backend/backend
```

The scenario-quality rules flag vague or thin Gherkin — a `Scenario
Outline` with no `Examples`, a scenario missing a `When`/`Then`, fewer than
three steps, a generic title, vague step language (`works`, `correctly`,
`as expected`, `etc`, `TODO`, `...`), or a `pack.yaml` scenario name that
has drifted from its template title.

```bash
# In CI — and before a pack feeds the harness — promote those to errors:
specgate pack lint --pack-root ./domain-packs --pack reservations-backend/backend --strict
```

This matters because the pack's scenarios become the **reward signal** for
the harness (Step 12): weak scenarios let the harness wave through weak
code.

### 10.3 See the reference graph — `pack lint --graph`

The hardest part of authoring a pack is keeping the
`REQ → UC → CMD/QUERY/AGG → EVT` cross-references consistent by hand.
`--graph` draws that spine so you can _see_ it:

```bash
# Mermaid (default) — renders natively in GitHub and VS Code
specgate pack lint --pack-root ./domain-packs --pack reservations-backend/backend --graph

# Graphviz DOT
specgate pack lint --pack-root ./domain-packs --pack reservations-backend/backend --graph --graph-format dot
```

A reference to an ID/name that does not exist becomes a red **missing**
node in the diagram **and** is listed on stderr — and the command exits
non-zero, so `--graph` doubles as a CI link-check.

### 10.4 Invert the flow — `pack infer`

Writing the model first (requirements → use cases → commands → events) and
the scenarios last has a waterfall smell. `pack infer` flips it: write the
`.feature` first, get a proposed `pack.yaml` skeleton back.

```bash
# still in ~/sandbox — a draft scenario, outside the pack
mkdir -p drafts
cat > drafts/reserve_spot.feature <<'EOF'
@REQ-001
Feature: Reserve a spot in advance

  Scenario: Reserving an available spot
    Given spot "A-12" is free between "09:00" and "11:00"
    When an operator reserves spot "A-12" for that window
    Then spot "A-12" is marked "Reserved" for that window
    And a "SpotReserved" event is emitted
EOF

specgate pack infer --from ./drafts/reserve_spot.feature
```

It heuristically maps a `@REQ-NNN` tag → a requirement reference; the
`Feature:` name → the use case name; each `When` step → a command **or a
query**; a quoted PascalCase token in a `Then` step → an event; each
`Scenario:` → a `scenarios[]` entry. Anything it cannot infer is left as an
explicit `TODO:` — a skeleton to review, never a silent guess. Output goes to
stdout (`--format json` for tooling); it never mutates `pack.yaml`.

Five things it does that are worth knowing, because each one used to be a
correction you made by hand:

- **The same operation is proposed once.** A happy path and its failure
  exercise one command; they used to arrive as two entries with two ids.
- **A `When` that reads becomes a query**, with a `QRY-` id — "searches",
  "views", "lists". The pack model already separates queries from commands;
  inference now does too.
- **Names drop the glue.** "10 more vehicles enter the facility" gives
  `MoreVehiclesEnterFacility`, not `MoreVehiclesEnterThe`.
- **Field names are proposed from the Gherkin** — `<placeholders>` in a
  Scenario Outline and `key: value` pairs — each with a `TODO` for its type.
  The names are in the file; the types are not, and a guessed type that looked
  confident is exactly what [ADR-0014](specs/adr/0014-pack-infer-heuristic.md)
  refuses.
- **`--from` repeats, and takes a directory.** A capability is rarely one file,
  and inferring per file proposes a shared command once per file:

  ```bash
  specgate pack infer --from ./drafts/            # every .feature in it
  specgate pack infer --from a.feature --from b.feature
  ```

```bash
# Keep the proposal in a file of its own to review:
specgate pack infer --from ./drafts/reserve_spot.feature > drafts/reserve_spot.inferred.yaml
```

Do not append it to `pack.yaml`: the fragment has its own `requirements:`,
`use_cases:`, `events:` and `scenarios:` keys, and `pack.yaml` already has
them, so `>>` leaves every key twice. Copy each entry you keep into the list
of the same name in `pack.yaml`, resolve its `TODO`s and `UC-XXX`, then run
`pack lint` (10.2).

---

## 11. Step 10 — Add a NEW requirement (as a pack author)

> 📦 **Run from:** the **pack repo** (e.g. a clone of
> `parking-management-specops`, or your own pack folder). This is the
> _other half_ of "adding a requirement" — Step 6 added one to a single
> project; this adds one to the **pack**, so **every** project that
> `specops sync`s will receive it.

### 11.1 Draft the scenario, then infer the model

```bash
# inside the pack repo
mkdir -p drafts
cat > drafts/waitlist.feature <<'EOF'
@REQ-006
Feature: Capacity waitlist

  Scenario: Joining the waitlist when the facility is full
    Given the facility is at full capacity
    When a driver requests entry
    Then the driver is added to the waitlist
    And a "DriverWaitlisted" event is emitted
EOF

specgate pack infer --from drafts/waitlist.feature
```

### 11.2 Merge the inferred skeleton into `pack.yaml`

Add the new `requirement`, `use_case`, `command`, `event` and `scenario`
entries to `pack.yaml`, replacing every `TODO:` with real values and fixing
the IDs so they fit the pack's numbering. Add the feature template under
`templates/features/…` and point the scenario's `template:` / `target:`
fields at it.

### 11.3 Lint — including the graph

```bash
specgate pack lint --pack-root . --pack backend --strict
specgate pack lint --pack-root . --pack backend --graph
```

`--strict` catches a weak new scenario; `--graph` shows the new
`REQ-006 → UC-006 → … → DriverWaitlisted` spine and shouts if you mistyped
a reference.

### 11.4 Version, tag, publish

```bash
# bump metadata.version in pack.yaml — this pack's went 1.1.0 → 1.2.0; the tag is separate:
git commit -am "feat: add capacity waitlist (REQ-006)"
git tag v0.2.0
git push --tags
```

### 11.5 Consumers adopt it — back in their projects

Now anyone with a project that uses this pack picks up `REQ-006` through
the normal Step 7 flow — **from inside their own implementation project**:

```bash
# 📍 inside smart-parking/  (NOT the pack repo)
specgate specops diff --pack-version v0.2.0 --var …   # preview: + waitlist feature, ~ matrix
specgate specops sync --pack-version v0.2.0 --var …   # three-way merge into the project
specgate status                                       # REQ-006 now shows as pending
```

That is the full pack-author loop: **draft scenario → `pack infer` → merge
→ `pack lint --strict --graph` → version + tag → consumers `diff` +
`sync`.**

---

## 12. Step 11 — Change a requirement that already shipped (`propose`)

> 📍 **Run from:** inside your project — `smart-parking/`.

### Concept

Step 6 added a requirement. This is the other case, the one you hit for the
rest of the project's life: **a requirement shipped, and now it has to
change.** It is the same loop — `propose`, `change approve`, `apply`,
`archive` — with a delta
that states only what moves, so the review reads the modification as intent.

This works on the requirements under `docs/specs/capabilities/` — the ones
changes and [drafts](start/write-the-brief.md) create. A requirement written
with `specgate new` lives only in `spec.md`: change that one by editing its
section and its scenario, and `check` and `apply` hold it to the same gate.

### Do it

Months on, reservations need a deposit. Open a second change and write only
what moves:

```bash
specgate propose reservations-need-a-deposit --capability reservations
```

```markdown
# Delta — reservations

## MODIFIED Requirements

### Requirement: REQ-007 — Reserve a spot in advance

The system SHALL require a deposit before confirming a reservation, and SHALL
release the spot if the deposit is not paid within 15 minutes.

#### Scenario: A reservation without a deposit expires

- GIVEN spot "A-12" is reserved but unpaid
- WHEN 15 minutes pass
- THEN the reservation is cancelled and the spot is free again

<!-- specgate:trace kind=functional -->
```

`MODIFIED` replaces the whole requirement block; it does not merge scenario
by scenario. While the change is open, `REQ-007` is judged as it will be after
archive: `status` lists it again and `archive` refuses until it is applied.
A person approves the change again, at a terminal; then extend its test to
cover the deposit, change the code, and deliver it:

```bash
specgate change approve reservations-need-a-deposit   # you, not the agent
specgate apply REQ-007
specgate archive reservations-need-a-deposit --dry-run   # the plan, nothing written
specgate archive reservations-need-a-deposit
```

```text
  ✔  Archived as 2026-10-19-reservations-need-a-deposit

    Specs         0 added · 1 modified · 0 removed
    Traceability  0 row(s) added · 1 updated · 0 removed
    Features      1 materialised

  ▲  features/reservations/REQ-007.feature  features/reservations/REQ-007.feature rewritten from REQ-007's modified scenarios.  [archive_feature_regenerated]
     fix: Review the diff: the feature file now matches the delta.
```

Archiving applies the delta to `docs/specs/capabilities/`, rewrites the
scenario under `features/`, updates the matrix row, and files the change. If a
test disproves the delta's wording while you build, fix the delta in the same
change — nothing was merged yet.

> **It composes with packs.** When the pack itself changes,
> `specgate specops diff --pack-version v0.2.0 --as-change --var …` writes a
> change folder, `docs/specs/changes/upgrade-backend-v0.2.0/`, in the older
> layout: `proposal.md`, `tasks.md` and a delta with one
> `ADDED`/`MODIFIED`/`REMOVED` requirement per requirement the version moves
> (here, `REQ-006` added) — no `discover.md` or `design.md`. It writes no
> generated file — `sync` still does that. As written, it fails `check`: the
> pack's REQ-006 body has no `SHALL`, an error under the standard preset
> (`no_rfc2119_keyword`). To make it pass, give each body a `SHALL` and its
> trace a `kind=` (approval refuses one without), then approve it:
>
> ```bash
> # in specs/backend/spec.md: "The system SHALL let drivers join a waitlist …"
> #                           <!-- specgate:trace kind=functional uc=UC-006 … -->
> specgate check                                          # passes
> specgate change approve upgrade-backend-v0.2.0          # you, at a terminal
> ```
>
> `change validate` still warns `layer_no_design` until it has a `design.md`
> (`specgate migrate 1.0` adds one from the proposal). You review an upstream
> upgrade as intent rather than as a file diff.

→ [Change a shipped requirement](reviewing-changes.md) for the full reference.

---

## 13. Step 12 — Automate delivery with the harness (`harness run`)

> 📍 **Run from:** inside your project — `smart-parking/`.

### Concept

Everything in Steps 4–6 — read the scenario, write the test, write the
code, run `apply` — is a loop a machine can drive. `harness run` is that
driver. For each pending requirement, in an **isolated `git worktree`** on a
fresh `harness/REQ-NNN` branch, it:

1. builds a self-contained prompt (the Gherkin scenario + `AGENTS.md` +
   the exact artifact paths + any previous failure),
2. shells out to **your** AI agent,
3. gates the result with `validate --strict` + your test command,
4. on green → marks it Implemented and commits; on red → retries, feeding the
   failure back into the next prompt,
5. prints a pass/fail/attempts report.

It is **vendor-neutral**: the agent is _any shell command_ that contains
the `{prompt_file}` placeholder. The harness never merges a branch — you
review and merge `harness/*` yourself — unless you ask for `--chain`, which
merges each green requirement before cutting the next
([The harness](harness.md#a-chain-of-requirements-merged-as-they-pass)).

### 13.1 Configure it — using **opencode** as the agent, with a project-wide prompt prefix

Start by generating the two files rather than copying them out of this page:

```bash
specgate harness init
```

It writes `harness.config.yaml` and `.harness/prompt-prefix.md`, detects your
gate from the build files it finds (`mvn -B test` here, from `pom.xml`), and
deliberately leaves `agent:` unset — which agent runs this is your choice and
your credentials. Read the prefix it generates and make it sound like your
team; the rest of this section is what a filled-in version looks like.

If you drive your editor with [opencode](https://opencode.ai), point the
harness at it. The harness writes each prompt to a temp file and substitutes
its path for `{prompt_file}`; `opencode run` takes a prompt string, so read
the file in:

```yaml
# harness.config.yaml — at the root of smart-parking/
harness_version: 1
agent: 'opencode run "$(cat {prompt_file})"'
test_cmd: "mvn -q test"
max_attempts: 3

# Project-wide directives prepended to every per-REQ prompt: Role,
# Active Project Boundary, Execution Policy. Use prompt_prefix for a
# one-liner; prompt_prefix_file for the realistic multi-line case.
prompt_prefix_file: ./.harness/prompt-prefix.md
```

```markdown
<!-- .harness/prompt-prefix.md -->

# Role

You are the Lead Technical Architect and Senior Backend Engineer.

# Active Project Boundary

- Current directory is the only scope. Do NOT scan siblings.

# Execution Policy

- Start coding. No planning-only output.
- Hexagonal architecture is non-negotiable (see AGENTS.md).
- Never modify AGENTS.md, spec.md, or features/**/*.feature.
```

With a config file you do not have to retype anything. (Any other agent
works the same way — e.g. `claude -p < {prompt_file}` or
`aider --yes --message-file {prompt_file}`.) The `prompt_prefix` /
`prompt_prefix_file` rides along on **every** per-REQ prompt, so your
universal directives are not duplicated and not forgotten.

### 13.2 Dry-run first

```bash
specgate harness run --dry-run
```

`--dry-run` builds and prints the prompt for every pending requirement
**without** invoking the agent or touching git. Read what opencode would
receive before you spend tokens.

### 13.3 Run it

```bash
# the working tree must be clean — the harness refuses a dirty tree
specgate harness run --agent 'opencode run "$(cat {prompt_file})"' --test-cmd "mvn -q test"
```

(If you put the agent and test command in `harness.config.yaml`, plain
`specgate harness run` is enough.)

```text
── harness report ──
  ✅ REQ-002  pass (1 attempt)   → harness/REQ-002
  ✅ REQ-003  pass (2 attempts)  → harness/REQ-003
  ❌ REQ-004  fail (3 attempts)  → harness/REQ-004
       Gate failed at: test command

  2 passed · 1 failed · 0 skipped
  Review and merge the harness/* branches you trust.
```

**Flags:** `--req REQ-NNN` (limit to specific requirements, repeatable —
great for trying one first), `--max-attempts <n>`, `--base-branch <ref>`,
`--timeout <seconds>`, `--keep-worktrees`, `--force` (recreate existing
`harness/*` branches), `--setup-cmd <cmd|none>` (the install each new worktree
runs), `--format json`. To watch a run as it happens, `specgate studio` shows
it in its Live section (`/live`) — see [The studio](studio.md#live).

The command exits non-zero if any requirement did not pass, so CI can gate
on it. Each result is a branch you can check out, inspect, and merge — or
throw away.

### 13.4 Inspect what the agent will receive (`harness prompt`)

```bash
specgate harness prompt REQ-004   # still pending: the run above left it failing (REQ-001 shipped in Step 5)
```

Prints the exact prompt the harness _would_ hand the agent for one REQ —
prefix included — without invoking the agent, creating worktrees, or
touching git. Use it to:

- iterate on `AGENTS.md` and `prompt_prefix` and see the effect immediately;
- copy-paste the prompt into a web AI when no CLI agent is available;
- review what the team's standing directives currently say.

Every prompt the harness actually sends during `harness run` is also
mirrored to `.specops/harness-prompts/REQ-NNN-<timestamp>-attempt-N.md`
for after-the-fact review. Commit or gitignore that folder per your
team's preference.

---

## 13½. Multi-stack: one pack, many implementations

The pack/implementation split lets you ship the **same domain spec** in
multiple stacks without duplicating requirements or scenarios. Each
implementation is its own repo:

```text
parking-management-specops@v0.1.0      ◄── one spec, stack-agnostic
        ├──► smart-parking-spring/      (STACK=Spring Boot, JUnit+Cucumber)
        ├──► smart-parking-quarkus/     (STACK=Quarkus,     JUnit+Cucumber)
        └──► smart-parking-micronaut/   (STACK=Micronaut,   JUnit+Cucumber)
```

Each project runs its own `specgate init` with a different `STACK` in the
config, its own `specgate specops add` against the **same** pack repo +
version + domain `--var`s, and its own harness loop. `spec.md` and
`features/**` are **identical** across stacks (rendered from the same pack).
`AGENTS.md` differs because its `{{STACK}}` substitution does, and so does
each traceability matrix: it maps a requirement to the file that implements
and the file that proves it, and those files differ per stack. In one
repository, `specgate init --multi-stack spring,quarkus,micronaut` sets up the
same arrangement under one root.

Useful for migration POCs, framework comparisons, educational material
("same problem, three stacks"). The architecture explicitly supports it —
see [`docs/specs/architecture.md`](./specs/architecture.md) §5.

---

## 14. Step 13 — Companion tooling

### MCP server

```bash
specgate mcp install --client claude   # or cursor — writes the client's MCP config
specgate mcp serve                     # what that config starts, over stdio
```

The server exposes the CLI as MCP tools — `specgate_status`, `specgate_check`,
`specgate_done`, `specgate_change_new`, `specgate_change_archive` and the rest
(the four verbs under their older names) — so an MCP-aware client
can drive the same loop natively. See [MCP server](mcp.md).

### Slash commands, for eleven agent tools at once

```bash
specgate agents init                     # or --tool claude,cursor
```

That writes `/specgate:explore`, `/specgate:draft`, `/specgate:new`, `/specgate:apply`, `/specgate:check`,
`/specgate:done`, `/specgate:propose`, `/specgate:archive` and `/specgate:onboard`, plus the instruction file each tool reads
— `.cursor/rules/`, `.github/copilot-instructions.md`, `CONVENTIONS.md` and so
on. They are thin on purpose: rather than restating the delta grammar, which
would be stale the moment it moved, they call `specgate change instructions
<artifact> --json` for it.

After a CLI upgrade, `specgate update` three-way merges those files so your edits
survive.

### Keeping an existing repository honest

This tutorial started from `init`, on a blank page. On a repository that
already has code, `specgate init` adopts it: it reads the layout, proposes the
capabilities the code already implies and writes the spec skeleton without
touching a line of source. `specgate onboard --tour` runs the whole loop —
propose, a test, `status`, `apply`, `archive`, `check` — on a temporary copy of
it and narrates each step ([command reference](commands.md#starting-a-project)).
`specgate doctor` reports what has drifted, with a fix per finding.

---

## 15. Command cheat-sheet

The 📍 / 📦 column is the thing to remember — **where** you run it.

| Command | Run from | What it does |
| --- | --- | --- |
| `specgate init [--config <f.yaml> --out <dir>]` | 📍 parent dir | Scaffold a new project, or adopt a repository that already has code |
| `specgate propose <id> [--capability <c>]` | 📍 project | Open a change: proposal, tasks, a delta to write, reserved ids |
| `specgate propose --from-brief [<module>]` | 📍 project | From a plan in `docs/brief.md` to a draft change, one module at a time |
| `specgate propose --from-ticket <KEY>` | 📍 project | From a Jira story to a change on its own branch, checked against the ticket |
| `specgate apply [<REQ-NNN …>] [--status <S>]` | 📍 project | Refuse with no test naming it; else run the gate, then mark it Implemented |
| `specgate status` | 📍 project | What each requirement still needs — open changes included — and the next command to run |
| `specgate archive <id> [<id> …] [--dry-run]` | 📍 project | Merge a change whose requirements are all Implemented |
| `specgate check` | 📍 project | The gate, locally and in CI: `validate --strict`, then your `test_cmd` |
| `specgate new "<title>"` | 📍 project | One requirement straight into `spec.md`: its section, its tagged scenario, its row |
| `specgate explore ["<question>"]` | 📍 project | A brief of where the project stands, to think with before a change exists |
| `specgate config set test_cmd "<cmd>"` | 📍 project | Tell `check` and `apply` how to run your tests |
| `specgate matrix [--check]` | 📍 project | Regenerate the traceability matrix from spec, tags and tests |
| `specgate plan [--json]` | 📍 project | The per-requirement detail for the specification's requirements — an open change's are in `status` |
| `specgate fix [--dry-run]` | 📍 project | Apply the repairs `validate` suggests |
| `specgate change status \| validate \| show \| list` | 📍 project | What to write next · check the deltas · inspect · enumerate |
| `specgate change approve <id>` | 📍 project, a person at a terminal | Approve a change before `apply` delivers its requirements |
| `specgate specops add --pack-repo … --pack-version … --pack … --var …` | 📍 project | Pull a pack in; writes `.specops.lock` and the `.specops/` baseline |
| `specgate specops diff [--pack-version …] [--var …]` | 📍 project | Preview what a sync would change — writes nothing |
| `specgate specops sync [--pack-version …] [--var …]` | 📍 project | Re-render and three-way merge the pack into the project |
| `specgate specops remove <pack-id>` | 📍 project | Drop a pack from `.specops.lock` (files stay) |
| `specgate specops diff --as-change` | 📍 project | Turn an upstream pack bump into a reviewable change |
| `specgate specops contribute --change <id>` | 📍 project | Send a local change back upstream to the pack (never pushes) |
| `specgate validate --against-lock` | 📍 project | Fail CI when the project drifted from the locked pack version |
| `specgate harness run [--agent "… {prompt_file}"] [--req …]` | 📍 project | Agent builds each pending requirement on its own branch; the gate decides |
| `specgate studio` | 📍 project | Local read-only view of the spec tree; `/live` shows the harness at work |
| `specgate agents init [--tool …]` | 📍 project | Slash commands and instruction files for your agent tools |
| `specgate mcp serve` | 📍 project | The MCP server over stdio |
| `specgate pack init --out … --name … --type backend\|frontend\|contracts\|mobile` | 📦 pack repo | Scaffold a pack skeleton |
| `specgate pack lint --pack-root … --pack … [--strict]` | 📦 pack repo | Lint a pack: schema, cross-refs, scenario quality |
| `specgate pack lint … --graph [--graph-format mermaid\|dot]` | 📦 pack repo | Render the pack reference graph; CI link-check |
| `specgate pack infer --from <feature> [--format json]` | 📦 pack repo | Propose a `pack.yaml` skeleton from a `.feature` |

**Three ways to add a requirement, side by side:**

| | As a change (Steps 6 and 11) | Quick, in `spec.md` | As a pack author (Step 10) |
| --- | --- | --- | --- |
| Where | 📍 your implementation project | 📍 your implementation project | 📦 the pack repo |
| 1 | `propose <id> --capability <c>` | `specgate new "<title>"` | draft a `.feature`, run `pack infer` |
| 2 | write the delta under `specs/<cap>/spec.md`, then a person runs `change approve <id>` | rewrite its section and scenario | merge the inferred skeleton into `pack.yaml` |
| 3 | a test that names the REQ, the code | a test that names the REQ, the code | add the feature template under `templates/` |
| 4 | `apply`, then `archive` | `apply` | `pack lint --strict --graph` |
| 5 | reviewable as intent, archived with a date | — | bump version, tag; consumers `specops diff` + `sync` |

In none of them do you edit the matrix: it is generated. The first column is
the daily loop — it leaves an audit trail of *why* a requirement was added or
changed, and `check` runs the same gate in CI for all three.

---

You have now exercised the commands a project uses day to day. For deeper reference
see [`docs/how-to.md`](./how-to.md), the
[domain-pack format spec](./specs/domain-pack-format.md), the
[SpecOps workflow](./specs/specops.md) and the
[harness spec](./specs/harness.md).

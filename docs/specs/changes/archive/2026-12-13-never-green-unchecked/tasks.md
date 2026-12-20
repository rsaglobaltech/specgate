# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-911 — no base branch: CI fails with the fix, local warns, every finding counts, commits skipped (SCN-911a, SCN-911b, SCN-911c)
- [x] 2.2 REQ-912 — a named SARIF not written means the check could not run (SCN-912a)
- [x] 2.3 REQ-913 — agent checks with no agent are skipped, not passed (SCN-913a)
- [x] 2.4 REQ-914 — nothing changed to mutate: the tool is not run (SCN-914a)
- [x] 2.5 REQ-911, REQ-912, REQ-913, REQ-914 — docs en + es: docs/quality.md

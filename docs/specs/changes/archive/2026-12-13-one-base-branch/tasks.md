# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-920 — one resolver for every command: CI target, pr.base, gitflow, origin's default (SCN-920a, SCN-920b, SCN-920c, SCN-920d)
- [x] 2.2 REQ-921 — a named base that cannot be used is not replaced (SCN-921a)
- [x] 2.3 REQ-922 — origin's branch over a stale local one (SCN-922a)
- [x] 2.4 REQ-920, REQ-921, REQ-922 — docs en + es: docs/gate/local.md, docs/fast-gate.md, docs/validating.md

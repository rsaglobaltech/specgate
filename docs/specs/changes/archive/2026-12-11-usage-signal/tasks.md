# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-885 — `usage_signal:` read by the gate policy, its problems, off by default, in the init template
- [x] 2.2 REQ-886 — a delivered scenario's signal found by its id, or its requirement's (shared); test files do not count
- [x] 2.3 REQ-887 — a call matched as code: across lines, `?.`, not in comments or strings
- [x] 2.4 REQ-888 — `usage_signal_missing` fails under `required: true`, warns under `warn`; the summary
- [x] 2.5 REQ-889 — `@no-usage-signal` listed as exempt with its reason; no reason is a warning
- [x] 2.6 REQ-885 — docs (en + es) beside the gate policy: the key, wiring the id into analytics, what to do when usage disagrees

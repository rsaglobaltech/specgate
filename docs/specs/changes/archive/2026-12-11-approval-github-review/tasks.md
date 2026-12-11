# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-880 — `approval:` in `.specgate/gate.yaml`, read and checked; absent, nothing changes
- [x] 2.2 REQ-881 — the changes a pull request carries: approved on the branch against the merge base, archived ones included
- [x] 2.3 REQ-882 — no approving review by a listed approver fails `check` with `approval_review_missing`; one passes
- [x] 2.4 REQ-883 — reviews that cannot be read fail with `approval_review_unavailable`; no pull request warns `approval_review_not_checked`
- [x] 2.5 REQ-882 — docs: docs/gate/policy.md, docs/gate/failures.md, docs/studio-team.md and their Spanish pages

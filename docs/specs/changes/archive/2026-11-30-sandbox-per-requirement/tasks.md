# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-829 — `sandbox.scope: requirement`: a sandbox per requirement, removed when it ends, kept for `--keep-worktrees` and an interrupted run, a test for each scenario
- [x] 2.2 REQ-830 — `sandbox.template`: `sbx create -t <template> --pull never`, recorded, a test for its scenario
- [x] 2.3 REQ-831 — doctor and run's preflight check each agent's credential in `sbx secret ls`, a test for its scenario
- [x] 2.4 REQ-829, REQ-830 — `sandbox.scope` and `sandbox.template` in `specgate config`

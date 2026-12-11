# Tasks

> Owner: developer — each task is verifiable and names the requirement it
> delivers (REQ-NNN).

## 1. Specification

- [x] 1.1 Write the delta spec for each affected capability
- [x] 1.2 Run `specgate change validate`

## 2. Implementation

- [x] 2.1 REQ-890 — a policy per branch, the branch from CI or git, said by check and validate (SCN-890a, SCN-890b, SCN-890c)
- [x] 2.2 REQ-891 — waivers with a reason, an owner and an expiry; expired ones fail; incomplete ones are problems (SCN-891a, SCN-891b, SCN-891c)
- [x] 2.3 REQ-892 — `check --sarif <file>` and GitHub annotations under `check --ci` (SCN-892a, SCN-892b, SCN-892c)
- [x] 2.4 REQ-890, REQ-891, REQ-892 — docs en + es: docs/gate/policy.md, docs/gate/failures.md

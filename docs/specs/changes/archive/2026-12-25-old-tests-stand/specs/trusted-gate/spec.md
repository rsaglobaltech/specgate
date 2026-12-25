# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-1004 — A change that cannot be approved is not checked in silence

The system SHALL, on `specgate check`, for each open change that is written, not approved, and that `specgate change approve` would refuse, warn with `change_not_approvable`, naming the first reason and how many there are, with `specgate change validate <id>` as the fix; and SHALL not fail the gate for it.

> An agent ran only `check`, which passed, and asked the person to approve. The approval was refused for a requirement with no kind, and the agent wrote the code without it (SG-23).

#### Scenario: SCN-1004a — A requirement with no kind

- GIVEN an open change whose requirement has no kind, not approved
- WHEN the Developer runs `specgate check`
- THEN the check passes and warns with `change_not_approvable`, naming the requirement and `specgate change validate`

#### Scenario: SCN-1004b — A change that can be approved

- GIVEN an open change with nothing left to fix, not approved
- WHEN the Developer runs `specgate check`
- THEN the check does not warn with `change_not_approvable`

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

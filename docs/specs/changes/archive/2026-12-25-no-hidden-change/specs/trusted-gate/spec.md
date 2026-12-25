# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-1027 — A copy of the old text hides no change

The system SHALL, when it compares the requirements delivered at the merge base as REQ-983 says, compare every definition of a requirement and every scenario of an identifier that the branch holds, in any file and at any place of it, and not the first it reads; SHALL report each that says what no definition or scenario of the merge base said, naming its file, at the level REQ-983 gives to that same change with no copy; and SHALL say nothing of a copy that says the same, of a requirement or a scenario moved to another file, nor of several scenarios under one identifier that were already so at the merge base.

> SG-37, reproduced on 2026-12-24: with the old text copied into `docs/specs/capabilities/aa/spec.md`, a branch that edited or emptied the requirement in `spec.md` passed `check --base main` with no finding, under `standard` and under `strict`.

#### Scenario: SCN-1027a — The requirement changed, its old text in another file

- GIVEN REQ-031 Implemented on main under the preset strict, and a branch that changes its sentence in `spec.md` and copies the old one into a specification that is read before
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031 and `spec.md`, with the sentence before and after

#### Scenario: SCN-1027b — The requirement emptied, its old text in another file

- GIVEN REQ-031 Implemented on main under the preset standard, and a branch that empties it in `spec.md` and keeps a copy of the old one elsewhere
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming REQ-031

#### Scenario: SCN-1027c — A scenario changed, the old one above it

- GIVEN SCN-031a delivered on main under the preset strict, and a branch whose feature file has the old scenario and, below it, another with the same identifier and another result
- WHEN the Developer runs `specgate check --base main`
- THEN the gate fails with `contract_changed_on_branch` naming SCN-031a and both results

#### Scenario: SCN-1027d — Moved, or said twice in the same words

- GIVEN a branch that moves REQ-031 from `spec.md` to a capability, and another that copies it there word for word
- WHEN the Developer runs `specgate check --base main` on each
- THEN the gate says nothing of REQ-031

#### Scenario: SCN-1027e — One identifier for several scenarios

- GIVEN SCN-031a on two scenarios of main, one per kind of customer, and a branch that changes only the code
- WHEN the Developer runs `specgate check --base main`
- THEN the gate says nothing of SCN-031a

<!-- specgate:trace status=Implemented actor=Developer kind=functional -->

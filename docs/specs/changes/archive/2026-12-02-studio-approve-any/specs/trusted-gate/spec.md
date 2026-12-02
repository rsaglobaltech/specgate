# Delta — trusted-gate

## MODIFIED Requirements

### Requirement: REQ-660 — An approved change's scenarios are feature files before any code

The system SHALL, when a change's three layers are approved — with the command or with the studio's Approve —, write each of its requirements' scenarios as `features/<capability>/<REQ>.feature` — or the file its trace names — tagged `@change:<change>` while the change is open, so the scenarios are executable before the code is written (BDD, then TDD); SHALL write them again with `specgate change features <change>` when the delta changes after approval; and SHALL drop the tag when the change is archived.

> "¿No debería escribirse el feature antes de empezar a programar, para que los tests de TDD con Cucumber pasen? BDD y TDD son importantes: ese es el sentido de specgate, un gate siempre" (2026-11-22). Two requirements were built and no feature file existed: they were written only at archive.
>
> Amended by studio-approve-any: on 2026-12-02 a change approved in the studio had no feature files until archive; only the command wrote them.

#### Scenario: SCN-660a — Approved, before any code

- GIVEN a project whose draft-pedidos has REQ-031 with the scenarios SCN-031 and SCN-032
- WHEN the Developer approves draft-pedidos's discover, design and tasks layers
- THEN `features/pedidos/REQ-031.feature` exists, tagged `@change:draft-pedidos`, with SCN-031 and SCN-032 tagged in it

#### Scenario: SCN-660b — Archived, the tag dropped

- GIVEN draft-pedidos approved and every requirement applied
- WHEN the Developer archives draft-pedidos
- THEN `features/pedidos/REQ-031.feature` keeps its scenarios and no longer has `@change:draft-pedidos`

#### Scenario: SCN-660c — Approved in the studio, before any code

- GIVEN a project whose draft-pedidos has REQ-031 with the scenarios SCN-031 and SCN-032, and passes its checklist
- WHEN the Developer approves draft-pedidos with the studio's Approve
- THEN `features/pedidos/REQ-031.feature` exists, tagged `@change:draft-pedidos`, with SCN-031 and SCN-032 tagged in it

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-660.feature actor=Developer kind=functional -->

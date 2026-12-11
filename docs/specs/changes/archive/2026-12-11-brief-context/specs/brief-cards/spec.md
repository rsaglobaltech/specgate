# Delta — brief-cards

## ADDED Requirements

### Requirement: REQ-904 — The systems the product talks to

The system SHALL read a brief's `## Integrations` section (also `## Integraciones`, `## External interfaces` or `## Interfaces externas`), each list item written `<system> — direction: <in, out or both> — protocol: <protocol> — owner: <owner>`, the keys also `dirección`, `protocolo` and `responsable`; SHALL report on `specgate propose --from-brief --check` as the warning `B17_integration_incomplete` an item missing its direction, its protocol or its owner, naming what is missing, and as the warning `B17_integration_direction` a direction other than in, out or both (also entrada, salida, ambas); and SHALL hand every item, in the `DRAFTING.md` of every module, as the external systems its requirements name as the brief does. A brief with no such section SHALL get no finding about it.

#### Scenario: SCN-904a — A complete integration reaches every draft

- GIVEN a Lingo brief whose `## Integrations` says "- Stripe — direction: out — protocol: REST — owner: Finance"
- WHEN the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses` and `specgate propose --from-brief lessons`
- THEN the check reports no `B17` finding, and each `DRAFTING.md` lists the Stripe entry

#### Scenario: SCN-904b — An incomplete integration and an unknown direction

- GIVEN a Lingo brief whose `## Integrations` says "- School register — direction: sideways"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports the warnings `B17_integration_direction` for sideways and `B17_integration_incomplete` naming the protocol and the owner

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-904.feature actor=Developer kind=functional -->

### Requirement: REQ-905 — The data the product keeps, its class and its retention

The system SHALL read a brief's `## Data` section (also `## Data and privacy`, `## Privacy`, `## Datos`, `## Datos y privacidad` or `## Privacidad`), each list item written `<data> — class: <class> — retention: <period>`, the keys also `classification`, `clase`, `clasificación` and `retención` or `conservación`; SHALL report as the warning `B18_data_class` an item with no class or a class other than public, internal, confidential, personal or sensitive (also público, interno, confidencial, personal, sensible), and as the warning `B18_data_retention` personal or sensitive data whose retention is missing or states no number; and SHALL hand every item, in the `DRAFTING.md` of every module, as data its requirements keep within its class and retention. A brief with no such section SHALL get no finding about it.

#### Scenario: SCN-905a — Classified data with its retention reaches the drafts

- GIVEN a Lingo brief whose `## Data and privacy` says "- A student's email — class: personal — retention: 2 years after the last lesson"
- WHEN the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
- THEN the check reports no `B18` finding, and the `DRAFTING.md` lists the entry

#### Scenario: SCN-905b — Personal data kept with no retention, and an unknown class

- GIVEN a Lingo brief whose `## Data and privacy` says "- A student's address — class: personal" and "- Lesson notes — class: secret — retention: forever"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports the warnings `B18_data_retention` for the address and `B18_data_class` for secret

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-905.feature actor=Developer kind=functional -->

### Requirement: REQ-906 — A register of risks

The system SHALL read a brief's `## Risks` section (also `## Riesgos`), each list item written `<risk> — likelihood: <likelihood> — impact: <impact> — mitigation: <mitigation>`, the keys also `probabilidad`, `impacto` and `mitigación`; and SHALL report as the warning `B19_risk_incomplete` an item missing its likelihood, its impact or its mitigation, naming what is missing. A brief with no such section SHALL get no finding about it.

#### Scenario: SCN-906a — A complete risk

- GIVEN a Lingo brief whose `## Risks` says "- The payment provider is late — likelihood: medium — impact: high — mitigation: courses open without payment for 1 month"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it reports no `B19` finding

#### Scenario: SCN-906b — A risk with no impact and no mitigation

- GIVEN a Lingo brief whose `## Risks` says "- Teachers do not adopt it — likelihood: high"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports the warning `B19_risk_incomplete` naming the impact and the mitigation

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-906.feature actor=Developer kind=functional -->

### Requirement: REQ-907 — The brief's version, status and approvers

The system SHALL read the optional `version:`, `status:` and `approved_by:` fields of a brief's front matter; SHALL report as the warning `B20_status` a status other than draft, reviewed or approved (also borrador, revisado, aprobado), and as the warning `B20_approved_by` an approved brief whose `approved_by:` is missing or empty; SHALL report nothing when the fields are absent; and SHALL write the three fields and the `## Integrations`, `## Data and privacy` and `## Risks` sections, as comments, in the brief of `specgate propose --from-brief --new-brief`.

#### Scenario: SCN-907a — An approved brief with its approvers

- GIVEN a Lingo brief whose front matter says "version: 1.2", "status: approved" and "approved_by: [Finance, Head of studies]"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it reports no `B20` finding

#### Scenario: SCN-907b — An unknown status, and an approval with no approver

- GIVEN one Lingo brief whose front matter says "status: final" and another whose front matter says "status: approved" and no `approved_by:`
- WHEN the developer runs `specgate propose --from-brief --check` on each
- THEN the first reports the warning `B20_status` and the second the warning `B20_approved_by`, and both exit 0

#### Scenario: SCN-907c — The new brief shows them as comments

- GIVEN a project with no brief
- WHEN the developer runs `specgate propose --from-brief --new-brief`
- THEN `docs/brief.md` has commented `version:`, `status:` and `approved_by:` fields and commented `## Integrations`, `## Data and privacy` and `## Risks` sections, and `specgate propose --from-brief --check` reports no `B17`, `B18`, `B19` or `B20` finding on it

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-907.feature actor=Developer kind=functional -->

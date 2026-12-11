# Delta — brief-cards

## ADDED Requirements

### Requirement: REQ-900 — Stakeholders, apart from the actors

The system SHALL read an optional `stakeholders:` list in a brief's front matter, each item written `{ name: <name>, role: <role>, interest: <interest> }`, inline or one per line; SHALL treat no stakeholder as an actor — no surfaces asked, no `brief_actor_without_surfaces`, no `B9_actor_unnamed`, no scenario owed in a draft; and SHALL report on `specgate propose --from-brief --check` as the warning `B16_stakeholder_shape` a stakeholder with no role. A brief with no `stakeholders:` SHALL get no finding about it.

#### Scenario: SCN-900a — A sponsor and a regulator are not actors

- GIVEN a Lingo brief whose front matter lists the stakeholders "{ name: Finance, role: sponsor, interest: invoices match the courses sold }" and "{ name: Data protection officer, role: regulator, interest: GDPR }"
- WHEN the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
- THEN the check exits 0 with no finding naming either stakeholder, and the draft's `DRAFTING.md` asks for scenarios of Teacher and Student only

#### Scenario: SCN-900b — A stakeholder with no role

- GIVEN a Lingo brief whose stakeholders list "{ name: Legal }"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports the warning `B16_stakeholder_shape` for Legal

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-900.feature actor=Developer kind=functional -->

### Requirement: REQ-901 — A rule's id, priority, rationale and source

The system SHALL read a rule card written `R<n> [<priority>] <statement> — why: <rationale> — from: <source>`, each part optional, the priority one of MoSCoW's must, should, could or won't (also their Spanish debe, debería, podría, no), the keys also `rationale`/`por qué` and `source`/`fuente`; SHALL apply the rule checks B5, B6, B7 and B11 to its statement alone; and SHALL report as warnings `B16_rule_source` a source that names neither a stakeholder nor an actor of the front matter, `B16_rule_priority` a bracketed priority outside MoSCoW, and `B16_rule_id` an id that two rules of the brief use. A rule with none of these parts SHALL be read and checked as before.

#### Scenario: SCN-901a — The attributes are read and the statement is checked alone

- GIVEN a Lingo brief with the stakeholder Finance and the courses rule "R1 [must] A course holds at most 12 students. — why: teachers find big groups hard and slow to follow — from: Finance"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports no `B16` and no `B5_vague` finding for the rule

#### Scenario: SCN-901b — An unknown source, an unknown priority and an id used twice

- GIVEN a Lingo brief whose courses rules are "R1 [must] A course holds at most 12 students. — from: Marketing" and "R1 [urgent] A course has one teacher."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports the warnings `B16_rule_source` for Marketing, `B16_rule_priority` for urgent and `B16_rule_id` for R1

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-901.feature actor=Developer kind=functional -->

### Requirement: REQ-902 — A rule's attributes reach its requirement

The system SHALL list, in the `DRAFTING.md` of `specgate propose --from-brief <module>`, each rule of the module that carries attributes, with its id, priority, rationale and source, asking that the requirement the rule becomes carry them — `rule=`, `priority=` and `source=` in its `specgate:trace`, the rationale as a `> Why:` line under its `> Brief:` quote — and SHALL name each stakeholder with their role and interest; a module whose rules carry no attributes, in a brief with no stakeholders, SHALL get a `DRAFTING.md` without that list.

#### Scenario: SCN-902a — The attributes are handed to the draft

- GIVEN a Lingo brief with the stakeholder "{ name: Finance, role: sponsor, interest: invoices match the courses sold }" and the courses rule "R1 [must] A course holds at most 12 students. — why: the rooms seat 12 — from: Finance"
- WHEN the developer runs `specgate propose --from-brief courses`
- THEN its `DRAFTING.md` lists R1 with `priority=must`, `source="Finance"` and "the rooms seat 12", and names Finance as the sponsor

#### Scenario: SCN-902b — A brief without attributes drafts as before

- GIVEN a Lingo brief whose rules carry no attributes and which lists no stakeholders
- WHEN the developer runs `specgate propose --from-brief courses`
- THEN its `DRAFTING.md` has no list of rule attributes and no stakeholders

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-902.feature actor=Developer kind=functional -->

### Requirement: REQ-903 — Constraints, assumptions and dependencies

The system SHALL read a brief's `## Constraints` (also `## Restricciones`), `## Assumptions` (also `## Supuestos`) and `## Dependencies` (also `## Dependencias`) sections, one list item each; SHALL hand them, in the `DRAFTING.md` of every module, as the limits every requirement respects, the assumptions to copy into `assumptions.md` when a requirement relies on one, and what the product waits on; SHALL report no finding about a constraint naming a technology, nor about a section that is absent; and SHALL write the `stakeholders:` field and the three sections, as comments, in the brief of `specgate propose --from-brief --new-brief`.

#### Scenario: SCN-903a — The three sections reach every draft

- GIVEN a Lingo brief with `## Constraints` saying "- The school's servers run Spring Boot." and "- GDPR applies to every student's data.", `## Assumptions` saying "- Every student has an email address." and `## Dependencies` saying "- The school's payment provider is live before June."
- WHEN the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses` and `specgate propose --from-brief lessons`
- THEN the check reports no finding about them, and each `DRAFTING.md` lists both constraints, the assumption and the dependency

#### Scenario: SCN-903b — The new brief shows them as comments

- GIVEN a project with no brief
- WHEN the developer runs `specgate propose --from-brief --new-brief`
- THEN `docs/brief.md` has a commented `stakeholders:` field, commented `## Constraints`, `## Assumptions` and `## Dependencies` sections, a comment showing a rule with its attributes, and `specgate propose --from-brief --check` reports no `B16` finding on it

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-903.feature actor=Developer kind=functional -->

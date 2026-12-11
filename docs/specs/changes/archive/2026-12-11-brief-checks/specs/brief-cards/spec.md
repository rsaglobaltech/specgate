# Delta — brief-cards

## ADDED Requirements

### Requirement: REQ-908 — A rule that holds several conditions

The system SHALL report, on `specgate propose --from-brief --check`, as the warning `B21_rule_not_singular` a rule whose statement opens with a condition (when, if, while… and their Spanish words) that joins two clauses with "and", "or", "y" or "o", each clause with a verb, or that joins two obligations (must, shall, should, cannot, will, debe, puede…) with "and" or "y"; with a fix asking for one rule per condition. A rule that joins two names with "and" SHALL get no such finding.

#### Scenario: SCN-908a — Two conditions, and two obligations

- GIVEN a Lingo brief whose courses rules are "When a course is full and the term has started, joining is refused." and "A student must pay before the lesson and must cancel 24 hours ahead."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports the warning `B21_rule_not_singular` for each rule

#### Scenario: SCN-908b — Two names joined by and

- GIVEN a Lingo brief whose courses rules are "When a teacher and a student share a lesson, both see its notes." and "A course holds at most 12 students."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it reports no `B21` finding

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-908.feature actor=Developer kind=functional -->

### Requirement: REQ-909 — An open question has an owner and a date

The system SHALL read a question card written `<question> — owner: <who> — due: <date>`, the keys also `responsable` and `fecha`, `plazo` or `vence`; and SHALL report as the warning `B22_question_unowned` a question missing its owner or its due date, naming what is missing.

#### Scenario: SCN-909a — A question with its owner and its date

- GIVEN a Lingo brief whose courses question is "Can a student be in two courses at once? — owner: Head of studies — due: 2026-12-20"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it reports no `B22` finding

#### Scenario: SCN-909b — Questions missing their owner or their date

- GIVEN a Lingo brief whose courses questions are "Can a student be in two courses at once?" and "Is there a waiting list? — owner: Ana"
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports `B22_question_unowned` naming the owner and the due date for the first, and the due date for the second

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-909.feature actor=Developer kind=functional -->

### Requirement: REQ-910 — The required tier: a Why and a Quality section

The system SHALL report as the warning `B23_no_why` a brief with `## Module:` sections and no `## Why` section (or one of its aliases) that says something, and as the warning `B23_no_quality` a brief with no `## Quality` section (or one of its aliases) holding an entry, each with a fix saying that from the next minor release it stops the draft; SHALL still open the draft of such a brief; and SHALL report neither over pasted notes with no module section, which REQ-137 keeps working.

#### Scenario: SCN-910a — A 1.3 brief with neither section still drafts

- GIVEN a Lingo brief with modules, rules and examples, and no `## Why` and no `## Quality`
- WHEN the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
- THEN the check exits 0 with the warnings `B23_no_why` and `B23_no_quality`, and the draft opens

#### Scenario: SCN-910b — Both sections written, and a section left as a comment

- GIVEN one Lingo brief whose `## Why` says "A student finds today's lesson in under 10 seconds." and whose `## Quality` says "- reliability: Available 99.5% of each month.", and another whose `## Quality` holds only a comment
- WHEN the developer runs `specgate propose --from-brief --check` on each
- THEN the first reports no `B23` finding, and the second reports `B23_no_quality`

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-910.feature actor=Developer kind=functional -->

## MODIFIED Requirements

### Requirement: REQ-601 — Quality requirements under ISO/IEC 25010

The system SHALL read a brief's `## Quality` section (also `## Calidad`, `## Quality requirements`, `## Requisitos de calidad`, `## Non-functional requirements` or `## Requisitos no funcionales`), each list item written as `<characteristic> (<module>, …): <statement>` with the parenthesis optional; and SHALL report, on `specgate propose --from-brief --check` and before a draft opens: as the error `B14_quality_unmeasured` an entry whose statement uses a word no test can check or promises a quantity with no number; as the error `B14_quality_module` an entry naming a module that `modules:` does not list; as the warning `B14_quality_shape` an item with no characteristic; and as the warning `B14_quality_characteristic` a characteristic that is not one of ISO/IEC 25010:2023's nine — functional suitability, performance efficiency, compatibility, interaction capability, reliability, security, maintainability, flexibility, safety — nor a recognised alias of one, in English or Spanish, with a fix listing the nine. A brief with no such section SHALL get no B14 finding: whether it has one is the required tier's (REQ-910).

#### Scenario: SCN-601a — A quality entry no test can check

- GIVEN a Lingo brief whose `## Quality` section says "- performance efficiency: The course list loads fast."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 1 with `B14_quality_unmeasured` naming the entry's line, and `specgate propose --from-brief courses` refuses with `brief_not_ready`

#### Scenario: SCN-601b — Measured entries, an alias and an unknown characteristic

- GIVEN a `## Quality` section saying "- performance (courses): The course list loads in under 2 seconds for 500 students at once.", "- disponibilidad: 99.5% each month." and "- beauty: Every screen uses the school's colours."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0, reports `B14_quality_characteristic` for beauty with a fix naming the nine characteristics, and reports nothing for the other two

#### Scenario: SCN-601c — An unknown module and no characteristic

- GIVEN a `## Quality` section saying "- security (billing): Card numbers are never stored." and "- Every page meets WCAG 2.2 AA."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it reports the error `B14_quality_module` for billing and the warning `B14_quality_shape` for the second item

<!-- specgate:trace actor=Developer feature=features/brief-cards/REQ-601.feature kind=functional status=Implemented -->

### Requirement: REQ-602 — Objectives with a success you can measure

The system SHALL report as the warning `B15_why_unmeasured` a brief whose `## Why` section (also `## Por qué`, `## Goals`, `## Objectives` or `## Objetivos`) says something and states no number, with a fix asking for the problem, the objectives and a success measured with a value and a unit; and SHALL report no B15 finding when the section is absent or holds only comments: whether it has one is the required tier's (REQ-910).

#### Scenario: SCN-602a — A why with no number

- GIVEN a Lingo brief whose `## Why` says "Students lose track of their lessons. We want them to find them easily."
- WHEN the developer runs `specgate propose --from-brief --check`
- THEN it exits 0 and reports `B15_why_unmeasured`

#### Scenario: SCN-602b — A measured why, and a brief without one

- GIVEN one Lingo brief whose `## Why` says "A student finds today's lesson in under 10 seconds." and another with no `## Why` section
- WHEN the developer runs `specgate propose --from-brief --check` on each
- THEN neither reports a `B15` finding

<!-- specgate:trace actor=Developer feature=features/brief-cards/REQ-602.feature kind=functional status=Implemented -->

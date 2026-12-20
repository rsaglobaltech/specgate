# Delta — brief-cards

## MODIFIED Requirements

### Requirement: REQ-910 — The required tier: a Why and a Quality section

The system SHALL report as the error `B23_no_why` a brief with `## Module:` sections and no `## Why` section (or one of its aliases) that says something, and as the error `B23_no_quality` a brief with no `## Quality` section (or one of its aliases) holding an entry, each with a fix showing what to write; SHALL open no draft of such a brief; and SHALL report neither over pasted notes with no module section, which REQ-137 keeps working.

> Amended by brief-required-tier: both were warnings in 1.10, which announced this (#640).

#### Scenario: SCN-910a — A brief with neither section does not draft

- GIVEN a Lingo brief with modules, rules and examples, and no `## Why` and no `## Quality`
- WHEN the developer runs `specgate propose --from-brief --check`, then `specgate propose --from-brief courses`
- THEN the check exits 1 with the errors `B23_no_why` and `B23_no_quality`, and no draft opens

#### Scenario: SCN-910b — Both sections written, and a section left as a comment

- GIVEN one Lingo brief whose `## Why` says "A student finds today's lesson in under 10 seconds." and whose `## Quality` says "- reliability: Available 99.5% of each month.", and another whose `## Quality` holds only a comment
- WHEN the developer runs `specgate propose --from-brief --check` on each
- THEN the first reports no `B23` finding, and the second reports `B23_no_quality`

<!-- specgate:trace status=Implemented feature=features/brief-cards/REQ-910.feature actor=Developer kind=functional -->

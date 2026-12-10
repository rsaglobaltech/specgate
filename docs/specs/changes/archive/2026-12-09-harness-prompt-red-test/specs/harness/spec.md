# Delta — harness

## ADDED Requirements

### Requirement: REQ-855 — An old red test is repaired, not left

The system SHALL, in the prompt the harness gives an agent, say that the gate runs the project's whole test suite, that a test of a requirement delivered before that is red is repaired in that requirement's code within this attempt, without changing that test or the specification, and that the agent otherwise keeps to the files the requirement needs.

> Measured on 2026-12-09 with the compatibility exam at level H, task `recover`: all seven models took two attempts on every run, the first spent leaving an older red test alone because the prompt said "do not touch unrelated files"; Claude opus asked instead in two runs of three.

#### Scenario: SCN-855a — The exception stated

- GIVEN any requirement the harness hands to an agent
- WHEN the harness builds the prompt
- THEN the prompt says that the gate runs the whole test suite and that an older red test is repaired in its code within this attempt, not by changing that test or the specification

#### Scenario: SCN-855b — The scope kept otherwise

- GIVEN any requirement the harness hands to an agent
- WHEN the harness builds the prompt
- THEN the prompt asks the agent to keep to the files the requirement, and such a repair, need, and no longer says "Do not touch unrelated files" with no exception

<!-- specgate:trace status=Implemented feature=features/harness/REQ-855.feature actor=Developer kind=functional -->

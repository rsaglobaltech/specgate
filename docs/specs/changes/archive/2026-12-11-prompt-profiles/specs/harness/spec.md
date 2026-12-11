# Delta — harness

## ADDED Requirements

### Requirement: REQ-870 — Two prompt profiles, guided and lean

The system SHALL read `prompt_profile` from `harness.config.yaml`, `guided` or `lean`, `guided` when absent; SHALL give the agent, under `guided`, the prompt it gives today, unchanged; SHALL, under `lean`, quote of AGENTS.md only the team's text outside Specgate's block and the block's `## Never` and `## Project rules` sections, state the Definition of done as the stage's rules followed by its hard rules in one line each, and show no precedent even with `prompt_precedents: true`, leaving every other section as under `guided`; SHALL refuse any other value, naming both; and SHALL name the profile in `specgate harness prompt`.

> FreeHand (arXiv 2612.02442, December 2026): a lean prompt helped frontier models and cost a Sonnet-class model 6.7 points. Which profile is the default is decided by the exam's numbers (#591), not here.

#### Scenario: SCN-870a — No profile chosen: the prompt as it was

- GIVEN a project whose `harness.config.yaml` names no `prompt_profile`
- WHEN the harness builds the prompt for a requirement
- THEN the prompt is the same, character for character, as with `prompt_profile: guided`

#### Scenario: SCN-870b — The lean prompt

- GIVEN a project with `prompt_profile: lean`, `prompt_precedents: true`, an accepted precedent, and an AGENTS.md whose Specgate block has a header, `## Never` and `## Project rules`
- WHEN the harness builds the prompt for a requirement
- THEN the prompt quotes the `## Never` and `## Project rules` sections and not the block's header, its Definition of done ends with the three hard rules in one line each, it has no precedent section, and it is shorter than the guided prompt

#### Scenario: SCN-870c — A profile that does not exist

- GIVEN `prompt_profile: terse` in `harness.config.yaml`
- WHEN the harness reads its configuration
- THEN it refuses, saying that `prompt_profile` is `guided` or `lean`

#### Scenario: SCN-870d — The preview names the profile

- GIVEN a project with `prompt_profile: lean`
- WHEN the Developer runs `specgate harness prompt REQ-001`
- THEN the output says `Prompt` and `lean` before the prompt

<!-- specgate:trace status=Implemented feature=features/harness/REQ-870.feature actor=Developer kind=functional -->

Feature: Two prompt profiles, guided and lean

  @REQ-870 @SCN-870a
  Scenario: No profile chosen: the prompt as it was
    Given a project whose `harness.config.yaml` names no `prompt_profile`
    When the harness builds the prompt for a requirement
    Then the prompt is the same, character for character, as with `prompt_profile: guided`

  @REQ-870 @SCN-870b
  Scenario: The lean prompt
    Given a project with `prompt_profile: lean`, `prompt_precedents: true`, an accepted precedent, and an AGENTS.md whose Specgate block has a header, `## Never` and `## Project rules`
    When the harness builds the prompt for a requirement
    Then the prompt quotes the `## Never` and `## Project rules` sections and not the block's header, its Definition of done ends with the three hard rules in one line each, it has no precedent section, and it is shorter than the guided prompt

  @REQ-870 @SCN-870c
  Scenario: A profile that does not exist
    Given `prompt_profile: terse` in `harness.config.yaml`
    When the harness reads its configuration
    Then it refuses, saying that `prompt_profile` is `guided` or `lean`

  @REQ-870 @SCN-870d
  Scenario: The preview names the profile
    Given a project with `prompt_profile: lean`
    When the Developer runs `specgate harness prompt REQ-001`
    Then the output says `Prompt` and `lean` before the prompt

Feature: The exam runs the harness with a chosen prompt profile

  @REQ-871 @SCN-871a
  Scenario: The lean profile in the copy
    Given `specgate compat run --tool claude --level H --task deliver --runs 1 --prompt-profile lean --no-sandbox` with a fake agent
    When the run starts
    Then the copy's `harness.config.yaml` says `prompt_profile: lean`, and the run's line in runs.jsonl has `promptProfile` `lean`

  @REQ-871 @SCN-871b
  Scenario: No profile chosen
    Given `specgate compat run --tool claude --level H --task deliver --runs 1 --no-sandbox` with a fake agent
    When the run is recorded
    Then its line has `promptProfile` `guided` and the copy's `harness.config.yaml` names no profile

  @REQ-871 @SCN-871c
  Scenario: A profile the exam cannot apply
    Given `specgate compat run --tool claude --level L0 --prompt-profile lean`, or `--level H --prompt-profile terse`
    When the Developer runs it
    Then it is refused with `compat_bad_flag` and no agent starts

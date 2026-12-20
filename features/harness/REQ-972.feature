@change:harness-trust
Feature: Resuming a branch with nothing left to resume

  @REQ-972 @SCN-972a
  Scenario: The branch is already merged
    Given harness/REQ-000 ended at attempt 3 of 3, is merged into the base, and the base has a newer commit
    When a tool runs `specgate harness run --req REQ-000 --resume`
    Then the branch is recreated and the agent starts at attempt 1 with the newer commit

  @REQ-972 @SCN-972b
  Scenario: The attempts are spent
    Given harness/REQ-000 ended at attempt 3 of 3 and is not merged
    When a tool runs `specgate harness run --req REQ-000 --resume --max-attempts 3`
    Then no agent starts, the branch does not move, and the result names `--max-attempts 4` and `--force`

  @REQ-972 @SCN-972c
  Scenario: An attempt is left
    Given harness/REQ-000 ended at attempt 2 and is not merged
    When a tool runs `specgate harness run --req REQ-000 --resume --max-attempts 3`
    Then the agent starts at attempt 3 on that branch

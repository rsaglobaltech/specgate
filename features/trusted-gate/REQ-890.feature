Feature: The gate's policy can be stricter on some branches

  @REQ-890 @SCN-890a
  Scenario: A pull request into main is judged by main's policy
    Given a project where REQ-002 is Implemented with no test naming it, and a gate.yaml with `preset: strict`, `rules: { tdd: warning }` and `branches:` giving `main` `preset: strict`
    When the developer runs `specgate validate . --strict` with `GITHUB_BASE_REF=main` and `GITHUB_REF_NAME=7/merge`
    Then it exits 1 on `strict_tdd_1`, and says the policy is the one of branch `main`

  @REQ-890 @SCN-890b
  Scenario: A feature branch keeps the file's policy
    Given the same project, with `release/*` as a second entry
    When the developer runs `specgate validate . --strict` with `GITHUB_REF_NAME=feat/cancel`, and with `GITHUB_REF_NAME=release/1.10`
    Then the first exits 0, reporting `strict_tdd_1` as a warning and saying no entry of `branches:` matches `feat/cancel`, and the second exits 1 under `release/*`

  @REQ-890 @SCN-890c
  Scenario: A branch entry that cannot be read
    Given a gate.yaml whose `branches:` gives `main` `preset: lax` and `speed: fast`
    When the developer runs `specgate validate . --strict`
    Then it exits 1 with `gate_policy_invalid`, naming `branches.main`, `lax` and `speed`

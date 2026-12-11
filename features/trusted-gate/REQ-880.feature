Feature: Who may approve, in the gate's policy

  @REQ-880 @SCN-880a
  Scenario: Written on one line
    Given a project whose `.specgate/gate.yaml` says `approval: { via: github_review, approvers: [ana, luis] }`
    When `specgate validate --strict` runs
    Then it reports no `gate_policy_invalid`

  @REQ-880 @SCN-880b
  Scenario: A policy that cannot be read
    Given a `.specgate/gate.yaml` whose `approval:` says `via: signature` and lists no approvers
    When `specgate validate --strict` runs
    Then it fails with `gate_policy_invalid` naming `signature` and the empty list of approvers

  @REQ-880 @SCN-880c
  Scenario: No policy, nothing changes
    Given a branch that approves the change export-csv, in a project whose gate.yaml has no `approval:`, inside a pull request's CI
    When `specgate check` runs
    Then it reads no review and says nothing of reviews

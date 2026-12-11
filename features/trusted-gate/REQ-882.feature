Feature: An approval counts once an approver approves the pull request

  @REQ-882 @SCN-882a
  Scenario: No review
    Given a branch that approves export-csv, under `approvers: [ana, luis]`, in the CI of pull request 7, which has no review
    When `specgate check` runs
    Then it fails with `approval_review_missing` naming export-csv, pull request 7, ana and luis

  @REQ-882 @SCN-882b
  Scenario: Approved by a listed approver
    Given the same pull request, approved on GitHub by Ana
    When `specgate check` runs
    Then it says nothing of `approval_review_missing`, and the gate passes

  @REQ-882 @SCN-882c
  Scenario: Approved by someone else, or taken back
    Given the same pull request, approved by mallory, who is not listed, and by luis, whose later review requests changes
    When `specgate check` runs
    Then it fails with `approval_review_missing` naming export-csv

# Delta — trusted-gate

## ADDED Requirements

### Requirement: REQ-880 — Who may approve, in the gate's policy

The system SHALL accept in `.specgate/gate.yaml` an `approval:` with `via: github_review` and `approvers:`, a list of GitHub logins, written as a block or on one line; SHALL fail `validate --strict` with `gate_policy_invalid` when `via` is anything else or the list is empty, naming each problem with its fix; and SHALL, without `approval:`, check approvals as before and read no review.

> Measured on 2026-12-10: `change approve` wants a terminal and the studio wants its page's `Origin`; a process can fake both (issue #574).

#### Scenario: SCN-880a — Written on one line

- GIVEN a project whose `.specgate/gate.yaml` says `approval: { via: github_review, approvers: [ana, luis] }`
- WHEN `specgate validate --strict` runs
- THEN it reports no `gate_policy_invalid`

#### Scenario: SCN-880b — A policy that cannot be read

- GIVEN a `.specgate/gate.yaml` whose `approval:` says `via: signature` and lists no approvers
- WHEN `specgate validate --strict` runs
- THEN it fails with `gate_policy_invalid` naming `signature` and the empty list of approvers

#### Scenario: SCN-880c — No policy, nothing changes

- GIVEN a branch that approves the change export-csv, in a project whose gate.yaml has no `approval:`, inside a pull request's CI
- WHEN `specgate check` runs
- THEN it reads no review and says nothing of reviews

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-880.feature actor=Developer kind=functional -->

### Requirement: REQ-881 — The changes a pull request carries

The system SHALL, under `approval: { via: github_review }`, take as carried by the branch each change whose approval — its `approvals.json`, else the `approved:` line of its `change.yaml` — is not empty and differs from the same change's at the merge base with the base `check` compares with, or, without one, the pull request's base branch; SHALL count a change the branch archived in a folder the base does not have; SHALL NOT ask again for a change whose approval the base already holds; and SHALL, with no base to read, carry every open change that has an approval.

#### Scenario: SCN-881a — Approved on the branch

- GIVEN a branch of main that approves the open change export-csv
- WHEN `specgate check --base main` runs with the approval policy and no pull request
- THEN it names export-csv as a change whose approval was not checked

#### Scenario: SCN-881b — Approved on the base, archived on the branch

- GIVEN export-csv approved on main, and a branch that only archives it
- WHEN `specgate check --base main` runs with the approval policy
- THEN it names no change of the branch

#### Scenario: SCN-881c — Approved and archived on the branch

- GIVEN a branch of main that approves export-csv and archives it
- WHEN `specgate check --base main` runs with the approval policy and no pull request
- THEN it names export-csv

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-881.feature actor=Developer kind=functional -->

### Requirement: REQ-882 — An approval counts once an approver approves the pull request

The system SHALL, under `approval: { via: github_review }` and inside a pull request's CI, read the pull request's reviews from GitHub and fail `specgate check` with `approval_review_missing` for each change the branch carries when no listed approver's last review that approves, requests changes or is dismissed is an approval, naming the change, the pull request and who may approve; and SHALL pass when one is.

#### Scenario: SCN-882a — No review

- GIVEN a branch that approves export-csv, under `approvers: [ana, luis]`, in the CI of pull request 7, which has no review
- WHEN `specgate check` runs
- THEN it fails with `approval_review_missing` naming export-csv, pull request 7, ana and luis

#### Scenario: SCN-882b — Approved by a listed approver

- GIVEN the same pull request, approved on GitHub by Ana
- WHEN `specgate check` runs
- THEN it says nothing of `approval_review_missing`, and the gate passes

#### Scenario: SCN-882c — Approved by someone else, or taken back

- GIVEN the same pull request, approved by mallory, who is not listed, and by luis, whose later review requests changes
- WHEN `specgate check` runs
- THEN it fails with `approval_review_missing` naming export-csv

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-882.feature actor=Developer kind=functional -->

### Requirement: REQ-883 — When the reviews cannot be read

The system SHALL, under `approval: { via: github_review }` with a change the branch carries, fail `specgate check` with `approval_review_unavailable` inside a pull request's CI when it has no repository or no token to read the reviews, or GitHub fails or refuses, saying which and what token to give; and SHALL, outside a pull request, warn with `approval_review_not_checked` that the approvals were not checked against a review, naming the changes and that the pull request's CI checks them, and let the gate pass.

#### Scenario: SCN-883a — No token

- GIVEN a branch that approves export-csv, in the CI of pull request 7, with no `GITHUB_TOKEN`
- WHEN `specgate check` runs
- THEN it fails with `approval_review_unavailable`, saying no token was given

#### Scenario: SCN-883b — GitHub refuses

- GIVEN the same pull request, with a token that GitHub answers with 403
- WHEN `specgate check` runs
- THEN it fails with `approval_review_unavailable` naming 403

#### Scenario: SCN-883c — No pull request

- GIVEN a branch that approves export-csv, on a machine with no pull request to read
- WHEN `specgate check` runs
- THEN it warns with `approval_review_not_checked` naming export-csv, and the gate passes

<!-- specgate:trace status=Implemented feature=features/trusted-gate/REQ-883.feature actor=Developer kind=functional -->

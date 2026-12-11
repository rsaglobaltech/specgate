# Discover: approval-github-review

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Approving a change is a person's act. Today it is enforced by intent: `specgate change approve` wants a terminal (REQ-748) and the studio wants its page's `Origin` (REQ-206). A process can fake both, so an agent that lies on purpose can approve its own change. A real lock needs something the agent does not hold: the person's account on the forge. Issue #574, option 1: the approval of a change counts in CI only when a listed approver has approved, on GitHub, the pull request that carries it.

## Use case

1. A team writes in `.specgate/gate.yaml` who may approve: `approval: { via: github_review, approvers: [ana, luis] }`.
2. A developer (or the studio's team mode, or an agent) approves the change `export-csv` on a branch and opens a pull request.
3. The pull request's CI runs `specgate check`. No listed approver has approved the pull request: the gate fails, naming `export-csv` and ana and luis.
4. Ana reviews the pull request on GitHub and approves it. CI runs again and the gate passes.

## Acceptance criteria

- AC-1: The policy is opt-in in `.specgate/gate.yaml`; without it nothing changes; a policy that cannot be read fails `validate --strict`, naming what is wrong.
- AC-2: The changes a pull request carries are those whose approval the branch adds or changes against where it left its base, a change archived on the branch included; an approval already on the base is not asked again.
- AC-3: In a pull request's CI, a change approved on the branch with no approving review by a listed approver fails the gate, naming the change and who may approve; an approving review by a listed approver passes; a later review of theirs that requests changes takes it back.
- AC-4: When the reviews cannot be read inside a pull request (no token, the forge refuses), the gate fails, saying why; outside a pull request the gate passes with a warning that the approvals were not checked and that the pull request's CI checks them.
- AC-5: It works with the studio's team mode: an approval made in the team studio arrives as a pull request, which a listed approver reviews like any other.

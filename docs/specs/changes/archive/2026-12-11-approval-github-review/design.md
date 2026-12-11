# Design: approval-github-review

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/gate-policy.ts` — reads `approval:` (block or flow form) into `GatePolicy.approval = { via: "github_review", approvers }`; an unknown `via`, or no approvers, is a problem of the policy (`gate_policy_invalid`, which `validate --strict` already reports).
- `scripts/lib/approval-review.ts` (new) — `carriedApprovals` (which changes the branch approves), `pullRequestContext` (the pull request CI runs for), `approvingReviewers` (the GitHub reviews), `approvalReviewFindings` (the diagnostics).
- `scripts/cli/commands/quality/CheckCommand.ts` — after the open changes are judged, runs `approvalReviewFindings` when the policy has `approval:`; an error fails the `changes` stage, a warning travels with it.

## Mechanisms

- AC-1 — `parseGatePolicy` accepts the key `approval`; without it `approval` is undefined and `check` never calls the module.
- AC-2 — the base is the one `check` compares ids with, else the pull request's base branch from the event (`origin/<base.ref>`). At the merge base, each change's approval is `approvals.json`'s text, else the `approved:` line of `change.yaml`, read from git for the open folder and for an archive folder of the same id. A change at HEAD — open, or archived in a folder the base does not have — is carried when its approval is not empty and differs from the base's. With no base to read, every open change with an approval is carried.
- AC-3 — `GET {GITHUB_API_URL}/repos/{repo}/pulls/{n}/reviews?per_page=100&page=k`, every page; per login (case ignored), the last review that is `APPROVED`, `CHANGES_REQUESTED` or `DISMISSED` decides; a comment does not. No listed approver approving → `approval_review_missing` per carried change, naming it, the pull request and the approvers. `enforce_from` turns it into a warning until its date, as every error of the policy.
- AC-4 — the pull request is `GITHUB_EVENT_PATH`'s `pull_request.number` (else `GITHUB_REF` `refs/pull/<n>/merge`), the repository `GITHUB_REPOSITORY`, the token `GITHUB_TOKEN` (else `GH_TOKEN`), the API `GITHUB_API_URL` (else `https://api.github.com`; `http` only for localhost). A pull request with no repository, no token, or an API that fails or answers non-2xx → `approval_review_unavailable` (error). No pull request → `approval_review_not_checked` (warning): the push to main after a merge, or a developer's machine, has no review to read, and failing there would fail every build of main.
- AC-5 — nothing changes in the studio: its team mode already sends every approval as a pull request (`studio/<user>/<change>`), opened with the studio's token; a listed approver reviews it on GitHub, and the pull request's CI checks it like any other.

## Channels

- `specgate check` (and `--json`): the findings in the `changes` stage; exit 1 on an error.
- Network: only inside a pull request's CI, only with `approval:` set; tests point `GITHUB_API_URL` at a server on 127.0.0.1.

## Decisions

- Logins, not teams, in the first cut: a team needs `read:org`, which `GITHUB_TOKEN` does not have.
- A review on an older commit still counts: GitHub's branch protection "Dismiss stale pull request approvals" is how a team asks for a review of the last commit, and the seals (REQ-740) already fail a requirement changed after its approval.
- Outside a pull request a warning, not a failure: the lock is the pull request's required check; failing pushes to main would fail what was already reviewed.

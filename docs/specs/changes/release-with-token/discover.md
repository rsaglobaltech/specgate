# Discover: release-with-token

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Since the change `release-next-first`, a release authenticates with npm only
without a stored token, which needs the package's owner to set npm up first.
The maintainer wants 1.12.1 published with the token the repository already
keeps, the one 1.12.0 went out with.

## Use case

1. A maintainer tags a version.
2. The release publishes it with the stored token, unless npm accepts the
   repository without one.
3. The version is tried before everybody gets it, as today.

## Acceptance criteria

- AC-1: A release can publish and move `latest` with the token the repository keeps.
- AC-2: Only the two steps that change npm receive the token.
- AC-3: Setting npm up to need no token stays possible, and described.
- AC-4: The order of a release does not change.

## Open points

- Assumed: the token stays until an owner sets npm up and a release is shown to have gone out without it; then it is deleted.
- Assumed: if npm refuses the token when the version is published, nothing goes out. If it refuses it only when `latest` moves, the version stays under `next`, and `latest` keeps the one before.
- Assumed: going back to an earlier version is still done by an owner by hand (REQ-1039): the rollback does not read the token.

# Discover: release-next-first

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

A release goes to npm, GitHub Packages and the container image at the same time, and each one
gives it to everybody at once. The installed package is tried only afterwards.
With 1.11.0 the image offered the new version about 25 minutes before npm; with
0.19.0 and 0.27.0 npm failed and the other two kept a version npm did not have
(issue #655). npm is also published with a stored token that npm is restricting,
because the token-free way was refused (issue #654). Since 2026-09-30 npm can also
move `latest` without a token, when the owner allows it.

## Use case

1. A maintainer tags a version.
2. It is published where nobody gets it by default, installed and used.
3. Only if it works, everybody gets it: npm first, then the other two.

## Acceptance criteria

- AC-1: When the trial fails, what people install by default does not change anywhere.
- AC-2: When npm fails, neither the image nor GitHub Packages is published.
- AC-3: No npm token is stored or used by a release or by a rollback.
- AC-4: A release candidate is still never what people get by default.
- AC-5: The guides say how to release and how to go back with what remains.

## Open points

- Assumed: going back to an earlier version on npm is done by an owner by hand, two commands with their second factor. npm lets one workflow act without a token, the one that publishes, and marking a version as deprecated is not among what it allows. The rollback workflow writes the two commands and still does the rest.
- Assumed: if npm refuses the token-free publish, the release stops with nothing published. The owner corrects the setting and the same run is repeated.
- Assumed: the tests run once per release, in the npm publish; the other two no longer repeat them.
- Assumed: the owner deletes the stored token after the first release that went out without it.

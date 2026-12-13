# Discover: quality-trust

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Issue #620, from the audit of 2026-12-13. The quality checks promise that a
container never mounts a host folder, but on Windows a drive path passes the
rule. The local SonarQube's default login and token are visible to any process
on the machine for a moment, and the token is kept inside the project, which
every check container can read. And the guide does not say what the container
rules do not protect against.

## Use case

1. A developer on Windows writes `c:/Users:/data` as a volume by mistake; it is refused.
2. SonarQube runs; no process listing shows its credentials.
3. The token SonarQube's check created lives outside the project; an older one inside it moves out by itself.
4. A reader of the guide learns what the container rules protect, and what they do not.

## Acceptance criteria

- AC-1: Only named volumes are accepted, on every platform.
- AC-2: SonarQube's credentials are never on a command line.
- AC-3: SonarQube's token is kept outside the project; an old one moves out.
- AC-4: The guide states the trust model plainly.

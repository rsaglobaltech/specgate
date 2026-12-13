# Design: quality-trust

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/QualityChecks.ts`: the volume rule.
- `scripts/lib/sonar-local.ts`: `helperCall(method, url, auth, form)` builds the child's arguments and input; `tokenFile(projectDir)` and `keptToken(projectDir)`.
- `docs/quality.md`, `docs/es/quality.md`: a "What the container rules protect" section.

## Mechanisms

- AC-1 — `^[a-z0-9][a-z0-9_.-]+:\/[^\s:]*(:(ro|rw))?$`: Docker's own volume names have two characters at least, so `c:` cannot be one; a second colon is only a mode. `config set` already refuses what the reader refuses.
- AC-2 — The helper script reads `[method, url, auth, form]` from stdin (`spawnSync`'s `input`); its argv is the script alone.
- AC-3 — `~/.specgate/sonar/<key>-<hash of the absolute path>.json`, mode 0600. `keptToken` reads it, else the legacy file, which it writes to the new place and deletes. The `.gitignore` line stays harmless.
- AC-4 — The guide says: `docker: true` mounts the Docker socket, which is root on the host; `network`, `env` and `volumes` apply only when a check runs in Docker, so `runner: auto` with the tool installed runs it locally without them; `harness.config.yaml` is trusted code, like a build script, not a sandbox.

## Channels

None.

## Decisions

- No refusal of `runner: auto` with `network: false`: documenting the trust model is enough; a rule would break working setups.

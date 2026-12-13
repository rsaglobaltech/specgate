# Design: quality-front-door

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/QualityChecks.ts`: `GENERATED` folders left out of `changedSources` and `changedClasses`.
- `scripts/lib/quality-presets.ts`: `toolOutputs(projectDir)` per application folder; Stryker's `--testRunner`; installs at error level.
- `scripts/cli/commands/quality/QualityCommand.ts`, `scripts/lib/studio-route.ts`: ignore the tool outputs wherever a preset is written.

## Mechanisms

- AC-1 — A path segment equal to one of the generated folders excludes the file. `quality init` adds each tool folder to `.gitignore` with the application folder's prefix.
- AC-2 — `@stryker-mutator/vitest-runner` → `--testRunner vitest`, `@stryker-mutator/jest-runner` → `--testRunner jest`; neither → commented, naming the one the test runner needs.
- AC-3 — `npm ci --no-audit --no-fund --loglevel=error`, `pnpm install --frozen-lockfile --loglevel=error`, `yarn install --frozen-lockfile`.

## Channels

None.

## Decisions

- Leaving generated folders out of the changed sources is kept beside the `.gitignore` lines: projects that ran `quality init` before get the fix without running it again.

# Design: honest-baseline

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/core/src/domain/Sarif.ts`: `shrinkFindings(baseline, check, findings)` returns the baseline and the counts; `fingerprint` reads `fingerprints` too; `newFindings` takes a rename map.
- `packages/core/src/domain/ChangeMeasures.ts`: `diffCoverage` matches entries as REQ-942 says and returns `unmeasured`.
- `scripts/cli/commands/quality/QualityCommand.ts`: `baseline` uses `shrinkFindings` without `--accept`.
- `scripts/lib/quality-run.ts`: `renamesSince(projectDir, base)` from `git diff --name-status -M`; every miss in the JSON.

## Mechanisms

- AC-1 — A check with a list: keep the intersection; count kept, fixed (in the list, not found) and new (found, not in the list). Without a list, or with `--accept`, record all.
- AC-2 — A fingerprint is `rule|path|hash`. For a finding in a renamed file the old-path variant is tried against the baseline. `partialFingerprints` and `fingerprints` merge, filled values only.
- AC-3 — Exact path; else the project's absolute path stripped; else suffix candidates at a `/` boundary, taken only when the entry matches one changed file and the file one entry. Files with changed lines and no entry go to `unmeasured`, shown beside the measure.

## Channels

None.

## Decisions

- The neighbour-line hash stays: changing it would invalidate every baseline written so far.
- A file missing from the report does not fail: JaCoCo leaves out interfaces and records, and type-only TypeScript has no executable lines.

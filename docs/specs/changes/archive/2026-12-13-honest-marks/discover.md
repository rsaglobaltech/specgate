# Discover: honest-marks

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The quality page shows a real run in which a weak test is caught. In that run,
a check that never ran carried the same green tick as the ones that passed,
and the last line called every check "passed or advised". A tool whose whole
promise is that nothing passes unchecked cannot draw a check it skipped as
passed.

## Use case

1. A developer runs the quality checks and sees, for each one, whether it passed, failed, only advised, or did not run.
2. The summary counts each of those apart.

## Acceptance criteria

- AC-1: A check that did not run is never drawn as passed.
- AC-2: A check that only advises and failed is drawn as a warning, not a pass.
- AC-3: The summary counts passed, advised and not run apart.

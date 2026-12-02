# Design: studio-acceptance

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/lib/acceptance.ts` — the state of each listed file; the first run, also as a background process.
- `scripts/lib/studio-app.ts` — `ChangeView` gains `acceptance`.
- `scripts/cli/commands/spec/StudioCommand.ts` — `/api/approve` with `layer: "acceptance"`.
- `studio/src/sections/changes/ChangePanel.tsx` — the acceptance block.

## Mechanisms

- AC-1 — `acceptanceView(dir, id)` returns null when the change lists none,
  else `{ files: [{ path, scenarios, state }], approved, run }`, the state
  from `acceptanceList` and `readAcceptanceSeals`: `sealed` when the seal's
  sha256 matches the file (line endings ignored, as REQ-758), `changed` when it
  does not or the file is gone, `unsealed` when it has no seal. `changes()`
  puts it on each `ChangeView` as `acceptance`.
- AC-2 — `/api/approve` with `layer: "acceptance"` calls `sealAcceptance` with
  the viewer, as the command does; it passes the origin check of REQ-206
  first, like any approval. Its refusals (`acceptance_file_missing`, …) are
  answered 422 with their message and fix.
- AC-3 — `approved` false: the block lists the files and says "Approve the
  change first"; no Seal button. The server refuses as well
  (`acceptance_change_not_approved`).
- AC-4 — After a seal, the studio starts the first run as a child process,
  not `spawnSync`, with the command `firstAcceptanceRun` builds; the result —
  `{ command, passed, output }`, with the same "lines that say why" — is kept
  in memory per change and given as `acceptance.run` (`running: true` while it
  runs). The page polls `/api/changes` as it already does.

## Channels

`/api/changes` gains `acceptance` per change; `/api/approve` takes `layer: "acceptance"` and answers `{ ok, sealed }`.

## Decisions

The first run happens in the studio's process as a child, not through
`change approve --layer acceptance`: that command refuses without a terminal
(REQ-748), and running it with a faked one is what REQ-206 forbids. A run lost
when the studio stops is not kept: `specgate check` runs the sealed tests anyway (REQ-759).

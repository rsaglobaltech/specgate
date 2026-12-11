# Design: lean-mcp-help

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `packages/mcp-spec-driven/src/catalog.ts` (new, written by hand): the listed
  core (`LISTED`), the two meta tools `specgate_describe` and `specgate_call`,
  `listedTools(env)` and `findTool(name)`. It reads `TOOLS` from the generated
  `tools.ts` and adds nothing to it, so the generated registry and the surface
  stay one-to-one.
- `packages/mcp-spec-driven/src/server.ts`: `tools/list` answers
  `listedTools(process.env)`; `tools/call` resolves through `findTool`, so the
  meta tools and every tool of `TOOLS` are callable by name.
- `scripts/lib/help-json.ts` (new): `flagsOf(help)` (moved from
  `scripts/semver/surface.ts`, which re-exports it), `flagDetails(help)`,
  `commandHelpJson(argv)`, `helpIndexJson(version)` and `diagnosticsOf(script)`.
- `bin/specgate.ts`: `--help --json` (or `-h --json`) anywhere in argv is
  answered before dispatch.
- `scripts/semver/surface.ts`: the contract also records `mcp:specgate_describe`
  and `mcp:specgate_call` (an addition: minor).
- `package.json` `files`: `contract/surface.json`, so the published CLI can
  read the JSON fields it promises.

## Mechanisms

- AC-1 — `LISTED` is `specgate_status`, `specgate_change_instructions`,
  `specgate_check`, `mark_requirement_done`, `read_spec`, then the meta tools:
  the daily loop's read, what to write next, the gate, delivering, and the
  spec; anything else is a `specgate_describe` away. The budget is 4,096 bytes
  of `JSON.stringify(result)`; a unit test measures it.
- AC-2 — `tools/call` still looks a name up in all of `TOOLS`; only the list
  changes. The contract's `mcp:` items are unchanged, so `contract:check`
  proves nothing was removed.
- AC-3 — `specgate_describe` with no `name` returns
  `{ tools: [{ name, summary, listed }] }`, the summary the description's first
  sentence; with `name`, `{ name, description, inputSchema, command, listed }`
  (`command` from the tool's `specgate` field, null for the native tools). An
  unknown name throws, which the server turns into `isError: true` as for any
  tool.
- AC-4 — `specgate_call` calls the target tool's own `handler`, so every guard
  inside a handler (C10-04's `assertContractEditable`, `guard_needs_person`,
  the declared-arguments filter) applies unchanged. A meta tool as target and
  an unknown name throw. `SPECGATE_MCP_LOG` records the target's name with
  `via: "specgate_call"`, so the compatibility exam counts what ran.
- AC-5 — `SPECGATE_MCP_TOOLS=all` lists every tool of `TOOLS` and the two meta
  tools. Read per request, so a test can set it.
- AC-6 — `commandHelpJson` finds the row (and sub-row) in `SURFACE`; runs the
  CLI's own `--help` for the same argv with `NO_COLOR=1`, as the contract
  snapshot does, and parses it: `usage` is the first line that starts with
  `specgate`, `flags` the names `flagsOf` finds, each with the `<arg>` written
  after it and the rest of its line as the description. `json` comes from the
  row, `jsonFields` from the `json:<command> ` items of
  `contract/surface.json` when the file is there, `mcp` from `mcpTools()`.
  `diagnostics` scans the command's compiled script and what it requires,
  transitively, leaving out `scripts/lib/` (shared by every command), for
  `error("code"`, `warning(`, `info(`, `fail(` and `diagnostic(…, "code"` in
  their compiled form (`(0, x.error)("code"`).
- AC-7 — `tests/unit/help-json-contract.test.ts` walks `commandItems()` and
  holds each `--help --json` flag list equal to `flagsOf` of its human help.
- AC-8 — `helpIndexJson` lists `SURFACE`: name, summary (`help`, else
  `coreHelp`), sub-commands with their summaries, `mcp`, `json`.
- AC-9 — CHANGELOG, Unreleased, under Changed.

## Channels

None.

## Decisions

- Two meta tools, not one: a describe that also ran tools would need a mode
  argument, and an agent reading a list should never run something by
  accident.
- The meta tools are not entries of the generated `TOOLS`: `TOOLS` is the
  surface's image and `surface-registry.test.ts` holds it there; they live in
  the server's catalog instead.
- `--help --json` reads the flags from the human help rather than declaring
  them: the human help is what the contract snapshot already freezes, so the
  two cannot disagree.
- The four `SPECGATE_MCP_TOOLS` values considered (`all`, a list of names,
  `core`, none) were cut to `all`: a list of names is a configuration surface
  nobody asked for yet.

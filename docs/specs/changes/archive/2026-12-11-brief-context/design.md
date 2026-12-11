# Design: brief-context

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`packages/core/src/domain/BriefCards.ts` (the three sections, the document
control fields, rules B17 to B20), `scripts/draft/drafting-guide.ts` and
`scripts/cli/commands/spec/DraftCommand.ts` (what a draft is handed),
`scripts/draft/brief-setup.ts` (the template).

## Mechanisms

- One reader for every entry of these sections: `entryAttributes(text)`
  splits `<head> — <key>: <value> — …` (em dash, en dash or `--`) into the
  head and the keys, each key mapped to its canonical name through a table of
  English and Spanish synonyms. The items come from `sectionItems`, the
  reader `brief-stakeholders` added for constraints (comments out, wrapped
  lines joined).
- AC-1 — `briefIntegrations`: `## Integrations` and its aliases.
  `B17_integration_incomplete` (warning) lists the missing keys of
  direction, protocol, owner; `B17_integration_direction` (warning) a
  direction outside in/out/both, inbound/outbound, entrada/salida/ambas.
  `BriefContext.integrations` hands the items, as written, to every
  `DRAFTING.md`.
- AC-2 — `briefData`: `## Data`, `## Data and privacy`, `## Privacy` and
  their Spanish names. `B18_data_class` (warning): no class, or one outside
  public, internal, confidential, personal, sensitive and their Spanish names.
  `B18_data_retention` (warning): a personal or sensitive item whose
  retention is missing or holds no digit. `BriefContext.data` hands the items
  to every `DRAFTING.md`.
- AC-3 — `briefRisks`: `## Risks`, `## Riesgos`. `B19_risk_incomplete`
  (warning) lists the missing keys of likelihood, impact, mitigation. Risks
  are not handed to drafts: they are the project's, not a requirement's.
- AC-4 — `briefDocumentControl`: `version:`, `status:` and `approved_by:`
  from the front matter, comments out; `approved_by:` an inline list or a
  single name. `B20_status` and `B20_approved_by` (warnings).
- AC-5 — `BRIEF_TEMPLATE` gains the three front matter fields as comments
  and the three sections inside the optional sections' comment. No rule
  reports an absent part.

## Channels

`propose --from-brief --check` (text and `--json`) shows the warnings, which
never stop a draft. No new command or flag.

## Decisions

- Every part is a warning: #493 keeps everything beyond the required tier
  optional.
- Integrations and data go to every draft, not to one module: any module may
  call a system or keep a piece of data, and the list is short.
- The status values are the issue's three; a brief's status is not the
  change's status and is never read by the gate.

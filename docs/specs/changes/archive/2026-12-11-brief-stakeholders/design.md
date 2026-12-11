# Design: brief-stakeholders

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

`packages/core/src/domain/BriefCards.ts` (stakeholders, rule attributes, the
three sections, rule B16), `packages/core/src/domain/DraftChecklist.ts`
(`withoutStakeholders`), `scripts/draft/brief-setup.ts` (the front matter's
actors, the template), `scripts/lib/domain-docs.ts` (the brief's actors),
`scripts/draft/drafting-guide.ts` and `scripts/cli/commands/spec/DraftCommand.ts`
(what a draft is handed).

## Mechanisms

- AC-1 — `briefStakeholders(brief)` reads `stakeholders:` from the front
  matter, comments out: `{ name, role, interest }` items inline or one per
  line, each with its line. `withoutStakeholders(front matter)` removes the
  field and its lines; `checkFrontMatter` and `briefActors` read actors from
  what is left, so a stakeholder never becomes an actor. `actorSurfaces`
  already needs `surfaces:` and is unchanged. `B16_stakeholder_shape`
  (warning): a stakeholder with no role.
- AC-2 — `ruleAttributes(text)` splits a rule card: a leading `R<n>`, a
  leading `[<priority>]`, and trailing ` — <key>: <value>` parts (em dash, en
  dash or `--`) whose key is `why`/`rationale`/`por qué`/`porque` or
  `from`/`source`/`fuente`/`origen`. The rest is the statement; B5, B6, B7 and
  B11 read only it. `B16_rule_source`: the source is not a stakeholder's name
  nor an actor's (case ignored). `B16_rule_priority`: the bracket is not
  must/should/could/won't, nor debe/debería/podría/no. `B16_rule_id`: the id
  is used by an earlier rule anywhere in the brief. A card without the parts
  has its text as statement: every existing check sees what it saw.
- AC-3 — `ModuleCards.attributes` lists each attributed rule of the module;
  `ModuleCards.stakeholders` the declared stakeholders. `DRAFTING.md`
  section 0 prints both, and the trace keys to write (`rule=R1
  priority=must source="Finance"`) with the rationale as `> Why:` under
  `> Brief:`. Nothing printed when both are empty.
- AC-4 — `briefConstraints(brief)` reads the three sections with the same
  section reader as `## Quality` (`sectionLines`, comments out, wrapped lines
  joined). `ModuleCards.constraints` carries them to every module's
  `DRAFTING.md`. B7 reads rules only, so a constraint naming a stack is no
  finding.
- AC-5 — `BRIEF_TEMPLATE` gains a commented `stakeholders:` field, a
  commented attributed rule in the module example and the three sections as
  comments. No rule reports an absent part.

## Channels

`propose --from-brief --check` (text and `--json`) shows the B16 warnings,
which never stop a draft. No new command or flag.

## Decisions

- Stakeholders live in the front matter, beside the actors, as #493 asks;
  the three sections live in the body, where a person writes prose.
- A rule's attributes are optional and inline, so a 1.3 brief is untouched.
- B16 warns, never errors: the parts are optional, and the source check is
  about traceability, not about what a draft gets wrong.

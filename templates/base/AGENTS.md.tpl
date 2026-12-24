# AGENTS.md — {{PROJECT_NAME}}

{{PROJECT_TYPE}} project · architecture: {{ARCHITECTURE}} · domain: {{DOMAIN}}
Stack: {{STACK}} · API: {{API_STYLE}} · Testing: {{TESTING}}

This project uses spec-driven development with `specgate`. `spec.md`,
`features/` and `docs/specs/` are the contract your work is judged against.

## Work

The loop is propose → test → apply → archive:

1. `specgate status` — what is left, and the next requirement.
2. New behaviour: `specgate propose <change-id>`, write its delta — what the
   request leaves open is a question in it — then stop: no code until a person approves.
3. Then write the test first: one per scenario, naming it (`REQ-007 SCN-007a`).
   A scenario no test names, or only a skipped one, is not proved.
4. Implement until its tests pass; then the next requirement of the change.
5. `specgate apply REQ-007` — refused unless the gate passes; the finished ones
   go together (`REQ-007 REQ-008`).
6. `specgate archive <change-id>` — once all is applied, and the reviewer says so.

Each step in detail: the `/specgate:*` commands, or
`specgate change instructions <artifact> --json`.

## From a brief or a Jira ticket

`specgate propose --from-brief <module>` or `specgate propose --from-ticket
<KEY>` opens the draft and writes `DRAFTING.md` — follow it, then re-run until
"Ready to review". Never archive a draft yourself: a person reviews it. Never
edit a change's `ticket.md`; start every commit message with the ticket key
(`KAN-13 REQ-007: …`), and never use Smart Commits (`#done`): they write to Jira.

## Never

- Edit `spec.md`, `features/`, `docs/specs/` or this file to make a test pass — nor a test: a red test of a requirement delivered before is repaired in its code, within your change.
- Choose or replace the stack. If Stack or Testing above is TBD, stop and ask
  the person to run `specgate config set stack "<their stack>"` (and
  `testing`), or `specgate init --forja` to have an application generated.
- Say work is done that `specgate check` has not passed.

## Project rules

{{STACK_RULES}}
{{ARCHITECTURE_MODELING_RULES}}
{{ARCHITECTURE_CHECKS}}

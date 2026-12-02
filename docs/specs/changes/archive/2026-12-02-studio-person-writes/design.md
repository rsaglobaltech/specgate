# Design: studio-person-writes

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/cli/commands/spec/StudioCommand.ts` — the POST gate before `specWrite`, and `writeAllowed`.

## Mechanisms

- AC-1 — A browser names the origin of every POST, its own page's included,
  so Approve from the page carries `Origin: http://localhost:<port>` (or the
  team's proxy origin, REQ-553). `writeAllowed` already accepts those.
- AC-2 — `/api/approve` is checked once more, after `writeAllowed`: with no
  `Origin` header it is answered 403 with the reason
  ("Approving is a person's act: approve it on the studio's page, or in a
  terminal with specgate change approve <id>.") before the body is read, so
  nothing is recorded.
- AC-3 — The other writes keep `writeAllowed`'s rule as it is, absent origin
  included: `specgate` tools and tests post them from Node.

## Channels

None: the page already sends what is needed.

## Decisions

This is the studio's half of the line REQ-746 draws for the command, and it
holds as far as that one does. The command trusts a terminal; the studio
trusts a browser's origin. A process that forges the header on purpose gets
through, as one that fakes a terminal does. Not done:

- Taking the token out of `/api/ping`: the page's HTML carries it too, and a
  reconnecting page needs it (REQ-434).
- Asking every write for an origin: answers and notes are not a person's act,
  and Node clients post them.

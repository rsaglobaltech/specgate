# Evidence — brief-template-actor

> Written by `specgate evidence brief-template-actor` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-246 — draft explains the front matter it needs

- No before: `specgate evidence before REQ-246`
- No screenshots: `specgate doctor` says how to have the runner keep them

### forja's template, modules empty

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title forja's template, modules empty
  actor A as Developer
  participant S as System
  Note over A,S: `docs/brief.md` with forja's front matter: actor `Customer` and `modules: []`, and the client's text below
  A->>S: `specgate draft` runs
  S-->>A: it explains the four fields, says `Customer` looks like the template's, and names `specgate draft --agent`
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

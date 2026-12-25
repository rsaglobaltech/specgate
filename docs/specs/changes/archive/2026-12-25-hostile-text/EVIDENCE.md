# Evidence — hostile-text

> Written by `specgate evidence hostile-text` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1011 — Hostile text does not leave the gate hanging

- No before: `specgate evidence before REQ-1011`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Thousands of empty lines

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Thousands of empty lines
  actor A as Developer
  participant S as System
  Note over A,S: a project whose `spec.md` ends with 200,000 empty lines and one word
  A->>S: the Developer runs `specgate check`
  S-->>A: it answers within 10 seconds more than without them
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The first name of the tool is still found

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The first name of the tool is still found
  actor A as Developer
  participant S as System
  Note over A,S: a project whose `spec.md` has a marker with the tool's first name
  A->>S: the Developer runs `specgate check`
  S-->>A: it fails and says how to migrate, as before
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-1012 — A pattern of the project that does not end is said

- No before: `specgate evidence before REQ-1012`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A pattern that never ends

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A pattern that never ends
  actor A as Developer
  participant S as System
  Note over A,S: a principle with `forbid="(a+)+$"` and a file with a line of forty `a` and an exclamation mark
  A->>S: the Developer runs `specgate check`
  S-->>A: it fails with `principle_too_slow`, naming the principle and the file
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A name with many wildcards

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A name with many wildcards
  actor A as Developer
  participant S as System
  Note over A,S: a gate policy with a branch name of eight wildcards that does not match the branch
  A->>S: the Developer runs `specgate check`
  S-->>A: it answers as with any name that does not match
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### What matched before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title What matched before
  actor A as Developer
  participant S as System
  Note over A,S: the names with wildcards of the guides, such as `src/**`, `*.ts` and `release/*`
  A->>S: each is matched with paths and branches
  S-->>A: each gives the answer it gave before
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Diagnostic {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class GlobDialect {
    <<interface>>
    +oneChar : boolean
    +slash : 'folders' | 'swallowed' | 'literal'
    +flat : boolean
    +ignoreCase : boolean
  }
  class SteeringResult {
    <<interface>>
    +principles
    +findings : Diagnostic[]
  }
  SteeringResult --> "0..*" Diagnostic : findings
  style GlobDialect fill:#e6f4ea,stroke:#2f7a45,stroke-width:2px
```

New since the base: `GlobDialect`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class Diagnostic {
    <<interface>>
    +severity : 'error' | 'warning' | 'info'
    +code : string
    +message : string
    +target : string
    +fix : string
    +file : string
    +line : number
  }
  class SteeringResult {
    <<interface>>
    +principles
    +findings : Diagnostic[]
  }
  SteeringResult --> "0..*" Diagnostic : findings
```

</details>

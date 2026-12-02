# Evidence — studio-report-gate

> Written by `specgate evidence studio-report-gate` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-217 — The report says what was built and how it was proven

- No before: `specgate evidence before REQ-217`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The report of a project half built

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The report of a project half built
  actor A as Developer
  participant S as System
  Note over A,S: a module with two requirements Implemented and one waiting for an answer
  A->>S: the report is read
  S-->>A: it counts 2 built of 3, lists both with their scenario, and names the one waiting with its question
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The report downloads

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The report downloads
  actor A as Developer
  participant S as System
  Note over A,S: studio is running
  A->>S: the report's download is opened
  S-->>A: it is an HTML page that names the project and needs nothing else to open
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProfileView {
    <<interface>>
    +name : string
    +agent : string
    +default : boolean
    +costHint : number | null
    +streams : boolean
  }
  class ReportData {
    <<interface>>
    +project : string
    +date : string
    +built : number
    +total : number
    +scenarios : number
    +gate
    +gaps
    +cost : number | null
    +minutes : number
    +modules : Array~
    +delivered : Array~
    +missing : Array~
    +answered : number
    +assumptions : number
    +quality
  }
  style ReportData fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `ReportData` — added `+gaps`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProfileView {
    <<interface>>
    +name : string
    +agent : string
    +default : boolean
    +costHint : number | null
    +streams : boolean
  }
  class ReportData {
    <<interface>>
    +project : string
    +date : string
    +built : number
    +total : number
    +scenarios : number
    +gate
    +cost : number | null
    +minutes : number
    +modules : Array~
    +delivered : Array~
    +missing : Array~
    +answered : number
    +assumptions : number
    +quality
  }
```

</details>

## REQ-304 — The report shows the two gaps

- No before: `specgate evidence before REQ-304`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A report after two runs

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A report after two runs
  actor A as Developer
  participant S as System
  Note over A,S: a project whose ledger records REQ-002, rejected at `quality check: pmd` and then passed, and REQ-003, passed at once
  A->>S: the studio's report is read
  S-->>A: it gives spec → implementation 50 % and intent → spec 0 %
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProfileView {
    <<interface>>
    +name : string
    +agent : string
    +default : boolean
    +costHint : number | null
    +streams : boolean
  }
  class ReportData {
    <<interface>>
    +project : string
    +date : string
    +built : number
    +total : number
    +scenarios : number
    +gate
    +gaps
    +cost : number | null
    +minutes : number
    +modules : Array~
    +delivered : Array~
    +missing : Array~
    +answered : number
    +assumptions : number
    +quality
  }
  style ReportData fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `ReportData` — added `+gaps`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class ProfileView {
    <<interface>>
    +name : string
    +agent : string
    +default : boolean
    +costHint : number | null
    +streams : boolean
  }
  class ReportData {
    <<interface>>
    +project : string
    +date : string
    +built : number
    +total : number
    +scenarios : number
    +gate
    +cost : number | null
    +minutes : number
    +modules : Array~
    +delivered : Array~
    +missing : Array~
    +answered : number
    +assumptions : number
    +quality
  }
```

</details>

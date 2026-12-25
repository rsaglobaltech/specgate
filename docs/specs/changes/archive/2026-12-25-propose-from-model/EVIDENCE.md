# Evidence — propose-from-model

> Written by `specgate evidence propose-from-model` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-1014 — A workshop's boards are named wherever a change can start

- No before: `specgate evidence before REQ-1014`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Found in the help

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Found in the help
  actor A as Developer
  participant S as System
  Note over A,S: a Developer with the boards of a workshop
  A->>S: they run `specgate propose --help`
  S-->>A: it names `specgate propose --from-model` with the boards or their folder, and lists a DDD workshop among the ways a change starts
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Its own help

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Its own help
  actor A as Developer
  participant S as System
  Note over A,S: a project
  A->>S: the Developer runs `specgate propose --from-model --help`
  S-->>A: it explains `specgate propose --from-model`, its `--agent` and the pages it leads to, and writes nothing
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-1015 — The boards by their folder, and by an agent

- No before: `specgate evidence before REQ-1015`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A folder with something else in it

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A folder with something else in it
  actor A as Developer
  participant S as System
  Note over A,S: a folder with the claims workshop's five boards and a `package.json`
  A->>S: the Developer runs `specgate propose --from-model` with the folder
  S-->>A: the three contexts are imported, siniestros is drafted, and `package.json` is named as left out
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Drafted by an agent

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Drafted by an agent
  actor A as Developer
  participant S as System
  Note over A,S: the claims workshop's boards and an agent command
  A->>S: the Developer runs `specgate propose --from-model` with the boards and `--agent`
  S-->>A: that agent is called with the drafting guide of siniestros
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### Classes — TypeScript

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class WorkshopImport {
    <<interface>>
    +contexts : string[]
    +added : string[]
    +written : string[]
    +ignored : string[]
    +assumed : number
    +actors : Array~
    +language : string | null
  }
  style WorkshopImport fill:#fff4d6,stroke:#b7791f,stroke-width:2px
```

Changed: `WorkshopImport` — added `+ignored : string[]`.

<details><summary>At the base</summary>

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
  class WorkshopImport {
    <<interface>>
    +contexts : string[]
    +added : string[]
    +written : string[]
    +assumed : number
    +actors : Array~
    +language : string | null
  }
```

</details>

## REQ-1016 — Every answer of propose --from-model is readable

- No before: `specgate evidence before REQ-1016`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The import and the draft in one document

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The import and the draft in one document
  actor A as Developer
  participant S as System
  Note over A,S: the claims workshop's boards
  A->>S: the Developer runs `specgate propose --from-model` with them and `--json`
  S-->>A: the document has the import with its contexts and the modules to draft next, and the draft of siniestros
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### What is wrong, said

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title What is wrong, said
  actor A as Developer
  participant S as System
  Note over A,S: no file, a file that does not exist, a file that is not JSON, and a JSON file that is no board
  A->>S: the Developer runs `specgate propose --from-model` with each, with `--json` and without
  S-->>A: each fails with a code and a fix, naming the file, and the project is as it was
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The same boards again

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The same boards again
  actor A as Developer
  participant S as System
  Note over A,S: the claims workshop imported and siniestros drafted
  A->>S: the Developer runs `specgate propose --from-model` with the boards again, with `--json` and without
  S-->>A: it says the models were written again and names `specgate propose --from-brief` as the next step, and the draft is untouched
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

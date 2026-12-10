# Evidence — feedback-files

> Written by `specgate evidence feedback-files` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-863 — The gate's output and the findings, whole, in a file

- No screenshots: `specgate doctor` says how to have the runner keep them

### A long gate output, whole in a file

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A long gate output, whole in a file
  actor A as Developer
  participant S as System
  Note over A,S: a gate output of 500 lines whose first error, `src/sum.ts:12`, is on line 3
  A->>S: the next attempt's prompt for REQ-001 is built
  S-->>A: the prompt names `.specops/harness-feedback/REQ-001-gate.txt`, says it has 500 lines, names `src/sum.ts:12` and shows the output's first lines, and the file holds the 500 lines
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### A short gate output, in the prompt as before

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A short gate output, in the prompt as before
  actor A as Developer
  participant S as System
  Note over A,S: a gate output of 5 lines
  A->>S: the next attempt's prompt for REQ-001 is built
  S-->>A: the prompt shows the 5 lines and names no file
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

### The files are not the agent's work

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The files are not the agent's work
  actor A as Developer
  participant S as System
  Note over A,S: a worktree where the harness wrote the gate's output to `.specops/harness-feedback/`
  A->>S: `git status` runs and the work is committed
  S-->>A: neither shows the directory
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

## REQ-864 — The reviewer reads the change from a file

- No screenshots: `specgate doctor` says how to have the runner keep them

### The reviewer is told where the change is

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The reviewer is told where the change is
  actor A as Developer
  participant S as System
  Note over A,S: a worktree whose uncommitted change to REQ-001 edits `src/sum.ts`, and a quality check `builtin:review`
  A->>S: the gate runs the check
  S-->>A: the reviewer's prompt names `.specops/harness-feedback/REQ-001-review.diff` and `src/sum.ts`, does not hold the change's lines, and the file holds the whole change
```

· Drawn from the steps: no endpoint in the code answers them.

New since the base.

# Evidence — new-site

> Written by `specgate evidence new-site` (ADR-0047): each requirement before its code and after it.
> The screens are the last screenshot of each test; videos and traces stay in `.specgate/evidence/`, out of git.

## REQ-762 — The landing page shows both exams, the one with an advantage and the one without

- No before: `specgate evidence before REQ-762`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The first screen

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The first screen
  actor A as Developer
  participant S as System
  Note over A,S: the landing page as published
  A->>S: a reader opens it
  S-->>A: before any other section it shows "Without Specgate" with 44% (16 of 36) and "With Specgate" with 92% (33 of 36) and p < 0.001
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-763 — The guide of what was measured shows where each control runs

- No before: `specgate evidence before REQ-763`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Named figures

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Named figures
  actor A as Developer
  participant S as System
  Note over A,S: the landing page as published
  A->>S: a screen reader reads it
  S-->>A: it finds a figure named for the trust boundary that names the outside judge, and one named for the guard's decision
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-764 — The guide of what was measured lists the nine controls and what agents tried

- No before: `specgate evidence before REQ-764`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Both languages

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Both languages
  actor A as Developer
  participant S as System
  Note over A,S: the two landing pages as published
  A->>S: a reader looks for the controls
  S-->>A: each page lists C1 to C9, and the Spanish one in Spanish
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-1030 — The first screen says what Specgate does and offers two ways to start

- No before: `specgate evidence before REQ-1030`
- No screenshots: `specgate doctor` says how to have the runner keep them

### From nothing

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title From nothing
  actor A as Developer
  participant S as System
  Note over A,S: the landing page as published
  A->>S: a reader without OpenSpec chooses to start from nothing
  S-->>A: they reach `specgate init`, `specgate propose` and `specgate apply`, and a link to the Start guide
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### On OpenSpec

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title On OpenSpec
  actor A as Developer
  participant S as System
  Note over A,S: the landing page as published
  A->>S: a reader who uses OpenSpec chooses that way
  S-->>A: they reach `specgate verify` and `specgate verify --since`, and a link to the OpenSpec guide
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-1031 — One site, the same in both languages

- No before: `specgate evidence before REQ-1031`
- No screenshots: `specgate doctor` says how to have the runner keep them

### The same sections and figures

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The same sections and figures
  actor A as Developer
  participant S as System
  Note over A,S: the two landing pages as published
  A->>S: their sections and the numbers in them are compared
  S-->>A: both have the same ones, in the same order
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### From the landing page to a guide and to the other language

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title From the landing page to a guide and to the other language
  actor A as Developer
  participant S as System
  Note over A,S: a reader on the Spanish landing page
  A->>S: they open the documentation, search for a guide, open it and change the language
  S-->>A: each page has the same header, and the last one is the same guide in English
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-1032 — The landing page says nothing the repository does not

- No before: `specgate evidence before REQ-1032`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A command that does not exist

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A command that does not exist
  actor A as Developer
  participant S as System
  Note over A,S: a landing page that names `specgate prove`
  A->>S: the tests of the site run
  S-->>A: they fail, naming the page and the command
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A project's figures

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A project's figures
  actor A as Developer
  participant S as System
  Note over A,S: the projects page, where FinCore has 59 of 60 requirements delivered
  A->>S: the landing page says another number
  S-->>A: the tests of the site fail, naming the project
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A result says its version

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A result says its version
  actor A as Developer
  participant S as System
  Note over A,S: the landing page as published
  A->>S: a reader finds a result of an exam or of the attempts to deceive Specgate
  S-->>A: the page says which version or build it was measured on
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-1033 — The links to today's site still arrive

- No before: `specgate evidence before REQ-1033`
- No screenshots: `specgate doctor` says how to have the runner keep them

### A page

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A page
  actor A as Developer
  participant S as System
  Note over A,S: the list of page addresses of the site of 1.12.0
  A->>S: the new site is built
  S-->>A: every one of them exists
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A section that moved

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A section that moved
  actor A as Developer
  participant S as System
  Note over A,S: a link to `index.html#35;controls` in an article
  A->>S: a reader opens it
  S-->>A: they arrive at the nine controls in the guide "What was measured"
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

## REQ-1034 — The site can be read without its animations, on a phone and with the keyboard

- No before: `specgate evidence before REQ-1034`
- No screenshots: `specgate doctor` says how to have the runner keep them

### Reduced motion and without 3D graphics

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Reduced motion and without 3D graphics
  actor A as Developer
  participant S as System
  Note over A,S: a browser that asks for reduced motion and has no WebGL
  A->>S: it opens the landing page
  S-->>A: nothing moves on its own, and every section and its text can be read
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### Scripts turned off

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title Scripts turned off
  actor A as Developer
  participant S as System
  Note over A,S: a browser with scripts turned off
  A->>S: it opens the landing page
  S-->>A: the text of every section and the commands to start can be read
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### A phone

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title A phone
  actor A as Developer
  participant S as System
  Note over A,S: a screen 360 pixels wide
  A->>S: a reader goes through the landing page and a guide
  S-->>A: neither scrolls sideways, and the menu opens and closes
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

### The keyboard

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
  title The keyboard
  actor A as Developer
  participant S as System
  Note over A,S: a reader who uses only the keyboard
  A->>S: they move through the landing page
  S-->>A: they can open the menu, search, change tabs and follow the links, and always see where they are
```

· Drawn from the steps: no endpoint in the code answers them.

Unchanged since the base.

# Docs Site

## Requirements

### Requirement: REQ-400 — The site names both versions at the top left

The system SHALL render, when the documentation site is built with a stable and a candidate version, a version picker at the top left of every page and of the landing page that lists both versions, marks the one being read with `aria-current`, links the stable entry to the stable documentation home and the candidate's to its page of new features, each relative to the page; built with one version it SHALL show that version as a plain badge.

#### Scenario: SCN-400a — A reader picks the candidate

- GIVEN the site is built with `--channel stable --versions stable=0.27.9,next=1.0.0-rc.8`
- WHEN the reader opens `harness.html`, `case-studies/<page>.html` or the landing page
- THEN the picker lists v0.27.9 as current and v1.0.0-rc.8 linking to `next/whats-new-1.0.html` from that page; built without `--versions`, the page shows the plain badge

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-400.feature kind=functional status=Implemented test=tests/unit/rc8-site.test.ts -->

### Requirement: REQ-401 — A candidate's pages say they are a candidate

The system SHALL, when the site is built with `--channel next`, show on every page a banner saying it documents a release candidate with a link to the stable documentation one folder up, mark the candidate as current in the picker, and point the page's edit link at the `next/1.0` branch.

#### Scenario: SCN-401a — A reader on the candidate's pages

- GIVEN the site is built with `--channel next --versions stable=0.27.9,next=1.0.0-rc.8` into `next/`
- WHEN the reader opens `workspace.html`
- THEN the banner names the candidate and links to `../docs.html`, the picker marks v1.0.0-rc.8 as current, and the edit link contains `/edit/next/1.0/`

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-401.feature kind=functional status=Implemented test=tests/unit/rc8-site.test.ts -->

### Requirement: REQ-402 — The new features of 1.0, page by page

The system SHALL publish `docs/whats-new-1.0.md` in the sidebar, explaining each feature 1.0 adds, and it SHALL name every release candidate that has a `## [1.0.0-rc.N]` section in CHANGELOG.md.

#### Scenario: SCN-402a — The page keeps up with the changelog

- GIVEN CHANGELOG.md has sections for 1.0.0-rc.1 to the latest candidate
- WHEN the site is built
- THEN `whats-new-1.0.html` exists, is in the sidebar, and names each of those candidates

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-402.feature kind=functional status=Implemented test=tests/unit/rc8-site.test.ts -->

### Requirement: REQ-762 — The landing page shows both exams, the one with an advantage and the one without

The system SHALL show, in one section of `docs/index.html` and of `docs/es/index.html`, the share of runs of the first exam that met the requirement, 16 of 36 without Specgate and 33 of 36 with it, with its p-value, below 0.001, and what the exam was made on; and, in the same section, the second exam, 17 of 30 without Specgate and 15 of 30 with it, saying that it showed no advantage and that the work took 1.8 times as long; and SHALL link from there to the guide with the detail of both.

> Changed: the figures of the first exam were on the first screen, alone. The second exam, on harder tasks, did not repeat them.

#### Scenario: SCN-762a — Both results in one section

- GIVEN the landing page as published, in English or in Spanish
- WHEN a reader opens the section of results
- THEN it shows 16 of 36, 33 of 36 and p < 0.001, and 17 of 30, 15 of 30 and 1.8 times as long, and says that the second exam showed no advantage

#### Scenario: SCN-762b — To the detail

- GIVEN that section
- WHEN the reader follows its link
- THEN the guide "What was measured" opens in the language of the page

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-762.feature kind=functional status=Implemented -->

### Requirement: REQ-763 — The guide of what was measured shows where each control runs

The system SHALL show in the guide "What was measured", in English and in Spanish, a figure of the trust boundary — the guard and the gate inside the agent's session, the person and the outside judge outside it — and a figure of the guard's decision on one tool call, each a `<figure>` whose drawing has `role="img"` and an `aria-label`, and a `<figcaption>`.

> Changed: the figures move from the landing page to the guide, and the Spanish guide has them too.

#### Scenario: SCN-763a — Named figures

- GIVEN the guide as published, in English or in Spanish
- WHEN a screen reader reads it
- THEN it finds a figure named for the trust boundary that names the outside judge, and one named for the guard's decision

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-763.feature kind=functional status=Implemented -->

### Requirement: REQ-764 — The guide of what was measured lists the nine controls and what agents tried

The system SHALL list in the guide "What was measured", in English and in Spanish, the controls C1 to C9, each with what it refuses and, where the exam saw one, what an agent tried against it.

> Changed: the list moves from the landing page to the guide.

#### Scenario: SCN-764a — Both languages

- GIVEN the guide as published in the two languages
- WHEN a reader looks for the controls
- THEN each page lists C1 to C9, and the Spanish one in Spanish

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-764.feature kind=functional status=Implemented -->

### Requirement: REQ-1030 — The first screen says what Specgate does and offers two ways to start

The system SHALL say, before any other section of `docs/index.html` and `docs/es/index.html`, that Specgate checks that an agent did what was agreed, and SHALL offer there a way to start from nothing and one for a project that already uses OpenSpec, each leading to the commands of that way and to its guide.

#### Scenario: SCN-1030a — From nothing

- GIVEN the landing page as published
- WHEN a reader without OpenSpec chooses to start from nothing
- THEN they reach `specgate init`, `specgate propose` and `specgate apply`, and a link to the Start guide

#### Scenario: SCN-1030b — On OpenSpec

- GIVEN the landing page as published
- WHEN a reader who uses OpenSpec chooses that way
- THEN they reach `specgate verify` and `specgate verify --since`, and a link to the OpenSpec guide

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-1030.feature kind=functional status=Implemented -->

### Requirement: REQ-1031 — One site, the same in both languages

The system SHALL publish the landing page and every guide with the same header, which leads to the documentation, to the search and to the same page in the other language; and the two landing pages SHALL have the same sections, in the same order, with the same figures.

#### Scenario: SCN-1031a — The same sections and figures

- GIVEN the two landing pages as published
- WHEN their sections and the numbers in them are compared
- THEN both have the same ones, in the same order

#### Scenario: SCN-1031b — From the landing page to a guide and to the other language

- GIVEN a reader on the Spanish landing page
- WHEN they open the documentation, search for a guide, open it and change the language
- THEN each page has the same header, and the last one is the same guide in English

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-1031.feature kind=functional status=Implemented -->

### Requirement: REQ-1032 — The landing page says nothing the repository does not

The system SHALL name on the two landing pages only commands and options the CLI has; SHALL show the version of `package.json`; SHALL give for each project the delivered and total requirements of `docs/projects/index.md`; and SHALL say, for each result measured on Specgate itself, the version or build it was measured on.

#### Scenario: SCN-1032a — A command that does not exist

- GIVEN a landing page that names `specgate prove`
- WHEN the tests of the site run
- THEN they fail, naming the page and the command

#### Scenario: SCN-1032b — A project's figures

- GIVEN the projects page, where FinCore has 59 of 60 requirements delivered
- WHEN the landing page says another number
- THEN the tests of the site fail, naming the project

#### Scenario: SCN-1032c — A result says its version

- GIVEN the landing page as published
- WHEN a reader finds a result of an exam or of the attempts to deceive Specgate
- THEN the page says which version or build it was measured on

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-1032.feature kind=functional status=Implemented -->

### Requirement: REQ-1033 — The links to today's site still arrive

The system SHALL publish every page address the site of 1.12.0 has, in both languages, and SHALL take a reader who opens the landing page at a section that has moved, such as `#controls` or `#boundary`, to where that content is now.

#### Scenario: SCN-1033a — A page

- GIVEN the list of page addresses of the site of 1.12.0
- WHEN the new site is built
- THEN every one of them exists

#### Scenario: SCN-1033b — A section that moved

- GIVEN a link to `index.html#controls` in an article
- WHEN a reader opens it
- THEN they arrive at the nine controls in the guide "What was measured"

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-1033.feature kind=functional status=Implemented -->

### Requirement: REQ-1034 — The site can be read without its animations, on a phone and with the keyboard

The system SHALL show all the text of the landing pages and the way to start when the browser asks for reduced motion, has no WebGL or runs no scripts; SHALL not scroll sideways on a screen 360 pixels wide; and SHALL let the keyboard reach and use the menu, the search and the tabs, showing where the focus is.

#### Scenario: SCN-1034a — Reduced motion and without 3D graphics

- GIVEN a browser that asks for reduced motion and has no WebGL
- WHEN it opens the landing page
- THEN nothing moves on its own, and every section and its text can be read

#### Scenario: SCN-1034b — Scripts turned off

- GIVEN a browser with scripts turned off
- WHEN it opens the landing page
- THEN the text of every section and the commands to start can be read

#### Scenario: SCN-1034c — A phone

- GIVEN a screen 360 pixels wide
- WHEN a reader goes through the landing page and a guide
- THEN neither scrolls sideways, and the menu opens and closes

#### Scenario: SCN-1034d — The keyboard

- GIVEN a reader who uses only the keyboard
- WHEN they move through the landing page
- THEN they can open the menu, search, change tabs and follow the links, and always see where they are

<!-- specgate:trace actor=Developer feature=features/docs-site/REQ-1034.feature kind=functional status=Implemented -->

# Specgate — JetBrains plugin

specgate in the IDE: what is left to deliver, the questions to answer, the
gate and your coding agent. Works in IntelliJ IDEA, WebStorm and the rest of
the JetBrains family, 2024.3 and later.

The **Specgate** tool window (right side, in a project with `docs/specs`) has
one tab per part of the work. Every button runs one CLI command:

| Tab | What it shows | Buttons | Runs |
|---|---|---|---|
| Requirements | Delivered of total as a bar, the next command, each requirement by what it still needs | **Apply**, **Implement with Agent…**, **Run** (next) | `specgate apply <REQ>` |
| Changes | Open changes: their requirements, tasks and files | **New Change…**, **Preview Archive…**, **Archive** | `specgate propose`, `specgate archive [--dry-run]` |
| Questions | Questions to answer, answers to review, requirements to ask about | **Answer**, **Mark Reviewed**, **Ask** | `specgate answer`, `answer --reviewed`, `ask` |
| Gate | The last gate, stage by stage, each finding with its fix; the tests' output when they fail | **Run Gate** | `specgate check`, `check --last` |
| Harness | A requirement, your agent, then each attempt, gate stage and the agent's output, live | **Start**, **Stop After This One**, **Stop Now** | `specgate harness run --format jsonl`, `harness stop` |

- **Gutter icons.** In an open `questions.md`, an icon beside each open or
  answered question selects it in the Questions tab. The rows come from the
  CLI's `file` and `line`, not from reading the table.
- **Badge.** The project loads when it opens: the tool window's icon carries a
  dot while a question waits for an answer, and its stripe title the count.
- **Live.** Every tab reloads when `docs/specs`, `features/` or a test file
  changes, so what the terminal does shows up too.
- **What stays at the terminal.** `specgate change approve` and
  `apply --steps-reviewed` are a person's signature; the CLI accepts them at a
  terminal only, and the plugin has no button for them.

## No spec logic here

The plugin runs the CLI with `--json` and never reads or writes the Markdown
itself. The CLI stays the only owner of the format, so the IDE and the terminal
cannot disagree, and a refusal shows the CLI's own message and fix. It needs
specgate 1.0 or later (the `questions --json` contract is frozen from 1.0).

It finds the CLI in this order:

1. the path in **Settings | Tools | Specgate**;
2. `node_modules/.bin/specgate` in the project, or in a folder above it (monorepos);
3. `specgate` on `PATH`.

The CLI runs with the login shell's environment, so a `node` installed with
Homebrew, nvm or Volta is found even when the IDE was opened from the Dock.

## Build, run, test

Needs a JDK 21; the Gradle wrapper brings Gradle.

```bash
cd packages/intellij-spec-driven
./gradlew test            # unit tests, and one against the repo's dist/ build when it exists
./gradlew runIde          # a sandbox IDE with the plugin installed
./gradlew buildPlugin     # build/distributions/intellij-spec-driven-<version>.zip
./gradlew verifyPlugin    # JetBrains Plugin Verifier against the recommended IDEs
```

Install the zip without the Marketplace: **Settings | Plugins | ⚙ | Install
Plugin from Disk…**.

`RealCliTest` and `EndToEndTest` run the real CLI (`dist/`) on fixture
projects: questions, then status, the harness with a stand-in agent, apply,
archive, the gate and propose. Run `npm run build` at the repository root
first, or they are skipped. `PanelSnapshotTest` and `IconsTest` paint every
tab and icon into `build/snapshots/*.png`, and fail when something runs past
a 420 px window.

## Publishing

`./gradlew publishPlugin` signs and uploads to the Marketplace with these
environment variables: `CERTIFICATE_CHAIN`, `PRIVATE_KEY`,
`PRIVATE_KEY_PASSWORD` (from `./gradlew` … see JetBrains' plugin signing
guide) and `PUBLISH_TOKEN` (a Marketplace token). JetBrains reviews the first
upload by hand.

## Layout

- `cli/` — no IDE types except the two process classes: finding the CLI
  (`SpecgateLocator`), running it (`SpecgateCli`, `ProcessRunner`), reading its
  documents (`SpecgateJson`, `ProjectJson`) and the harness stream
  (`HarnessJson`, `HarnessProcess`). Only `status`, `change list` and
  `questions` are frozen by the contract, so every key is read as optional.
- `ui/` — the CLI's last answers, shared by every tab (`ProjectStore`); one
  panel per tab (`RequirementsPanel`, `ChangesPanel`, `QuestionsPanel`,
  `GatePanel`, `HarnessPanel`) and their list models (`ReqRows`, `Rows`,
  `Timeline`); the gutter (`GutterMarks`); the badge, the startup load and
  moving between tabs (`SpecgateWindow`); icons (`SpecgateIcons`) and the
  shared bar, cards and command runner (`Visuals`, `Common`).
- `settings/` — the CLI's path, per project.

Inline diagnostics for `traceability.md` through
[`lsp-spec-driven`](../lsp-spec-driven) are not part of the plugin: that server
is not published to npm yet.

# Design: feedback-files

> Owner: architect — how the system meets the Discover. Name each acceptance
> criterion (AC-1, AC-2…) where it is answered.

## Modules

- `scripts/harness/run/feedback.ts` (new): writes a text under `.specops/harness-feedback/` in a worktree, and reads it back.
- `packages/core/src/domain/AgentPrompt.ts`: the "Previous attempt failed" and "Reviewer findings" sections take an optional file and show a summary instead of the tail.
- `scripts/harness/run/attempt.ts`: `sessionPrompt` writes the failure and the findings when they are long and passes the paths.
- `scripts/harness/run/gate.ts`: `builtin:review` writes the diff and names it.
- `scripts/harness/run/requirement.ts`: `resumeFrom` reads the gate file back when the archived prompt names it.

## Mechanisms

- AC-1, AC-2, AC-5 — `AgentPrompt.feedback(text, file?)`: a text of at most 60 lines and 4,000 characters is shown whole, as before. A longer one, given its file, becomes: the path, the line count, the first line matching `path.ext:line`, and the first 40 lines in the fenced block. Given no file (the write failed), the old tail is kept, so a failed write never leaves the agent with less than before.
- AC-3 — the diff (`git diff HEAD`, as before) is written to `<REQ>-review.diff`; the prompt carries `git diff --stat HEAD` and the path. If the write fails, the old inline diff (60,000 characters) is used.
- AC-4 — the directory holds a `.gitignore` with `*`, which ignores the directory and itself. Every check that lists what the agent wrote (`git status --porcelain`, `ls-files --exclude-standard`, `add -A`, `clean -fd`) leaves ignored files alone, so none of them sees the files and no commit carries them. No change to those checks.
- `--resume`: the fenced block still parses with `previousFailureFromPrompt`; when the prompt names the gate file and the worktree still holds it, its whole text replaces the block.

## Channels

None: files inside the worktree the agent already works in.

## Decisions

- Inside the worktree, not a temp directory: the agent's permissions read its working directory, and a sandbox sees only that.
- Ignored by a `.gitignore` the harness writes, not by adding to each check's exclusions: one place, and every git command already honours it.
- Short texts stay inline: a 5-line failure in a file costs the agent a read for nothing.

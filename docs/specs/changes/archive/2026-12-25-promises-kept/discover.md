# Discover: promises-kept

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Checking the documentation against what Specgate does, on 2026-12-24, left three
cases where it does not do what it says:

- On a Python or Go project, the security scan of the code is listed as on and
  passes. It reads no file: a real run answered "74 rules on 0 files", on code
  that runs the text it is given. With the rules of the language it was found.
- Setting up a Python project that lists its packages in `requirements.txt`,
  without being asked questions, makes a new Java project inside its folder. The
  guide says a folder with code is adopted as it is.
- Whoever turns off the effect of the gate in CI, so that work enters although
  the gate failed, is not reported.

## Use case

1. A Python, Go, C#, PHP, Ruby, Rust or Kotlin team turns on the strict checks and
   its own code is scanned; in a language with no rules, the answer says so.
2. A person or a script sets up Specgate in a folder with code, in any language,
   and the folder is adopted in place.
3. A branch makes CI go on when the gate fails. Whoever checks the branch is told,
   and by default it does not pass without an approved change.

## Acceptance criteria

- AC-1: No check is listed as on when it reads none of the project's code.
- AC-2: No folder with code gets a second project inside it unless asked for.
- AC-3: A gate that stops blocking in CI is named, with the file and what changed.
- AC-4: Correct work is not refused: a CI change that leaves the gate blocking is
  at most a warning, or nothing.
- AC-5: No command or option is added.

## Open points

- Assumed: a project already set up keeps its scan as it is. Setting the checks up again gives it the rules of its language.
- Assumed: a gate already without effect on the main branch is not reported: the comparison is with that branch.
- Assumed: in CI itself the message may only be seen in the log, because the job goes on by design. It stops the work when the gate runs elsewhere, on a machine or in another job; the guide says so and still asks for a review of the CI files by their owners.

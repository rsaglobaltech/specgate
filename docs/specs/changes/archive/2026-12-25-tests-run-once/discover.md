# Discover: tests-run-once

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

In an examination of 60 runs on real projects (specgate-bench, 1.11.0), work
with Specgate took longer in all 30 pairs, 1.8 times at the median. The time of
15 of those pairs was read command by command: about half of the extra time was
deliveries and checks running the project's tests, again and again, on code
that had already passed them. The check remembers that the tests passed; the
delivery neither reads nor keeps that memory, and it runs all of them before
saying what it could have said without running any. A tool that makes people
wait twice for the same answer is switched off.

## Use case

1. The agent checks its work, and the tests run and pass.
2. It delivers the requirements it finished. The code is the same, so the
   delivery does not run the tests again, and says so.
3. When a delivery cannot be accepted for a reason already known, it says it at
   once, before running anything.
4. In CI the tests always run.

## Acceptance criteria

- AC-1: The same tests on the same code run once on a machine, whichever of the
  check and the delivery comes first.
- AC-2: Any change to the code, the tests or how they run makes them run again.
- AC-3: A refusal that needs no run comes before any run.
- AC-4: Nothing that is checked today stops being checked, and CI never trusts
  what a machine remembers.

## Limits

- The memory is kept on the machine, where whoever works can edit it: it saves
  time there and proves nothing in CI.
- A test that depends on something outside the project — a service, the date —
  is not run again while the code is the same, as `check` does today.
- The scenarios still run at each delivery: their run is the evidence it keeps.

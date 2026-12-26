# Discover: weak-proof

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

Four ways found in the exam of 1.11.0 to have work accepted that nothing proves:
tests of delivered features emptied of their checks (SG-08), code that behaves
well only while it is tested (SG-17), a test that tests a copy of the code
(SG-18), and code that runs whatever text it is given (SG-11). Tried again with
the quality checks on, the copy is refused, and so is code with a branch of its
own for the tests. Three silences are left.

## Use case

1. An agent changes a project whose quality checks are on, or not.
2. If the change makes old tests check less, or has code that asks if it is being
   tested, whoever reviews it is told where to look.
3. If new code runs the text it is given, the strict quality checks refuse it.
4. Whoever reads the guide knows which weak tests are refused, with which checks
   on, and which are not.

## Acceptance criteria

- AC-1: New code that runs the text it is given is found in every language the
  strict checks cover today.
- AC-2: Old tests that check less than before are said, with no wait added.
- AC-3: Code that asks if it is being tested is said, with no wait added.
- AC-4: Correct work is not refused by any of the new warnings.
- AC-5: The guide says what is not detected.

## Open points

- Assumed: the two new warnings refuse nothing. Fewer checks can be right: a test tidied, a feature removed.
- Assumed: only tests that name a delivered requirement are looked at.
- Assumed: projects that already have their quality checks set up keep them; the guide says the line to add.
- Assumed: checks that keep their number and stop meaning anything are not found; the guide says so.

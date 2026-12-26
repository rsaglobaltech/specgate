# Discover: new-site

> Owner: product — what the business needs and why. No technology here: the
> design says how.

## Context

The site of 1.12.0 explains Specgate through its own parts: controls, a pipeline,
a trust boundary. Someone who arrives for the first time has to learn those
before knowing what it is for, and nothing on the first screen says that it also
works on a project that already uses OpenSpec.

A new landing page and a new look for the guides were designed with the
maintainer on 2026-12-24, in Spanish and English. They exist only as a prototype,
made before 1.12.0. Three delivered requirements (REQ-762, REQ-763, REQ-764) say
what the landing page shows today, and the new one does not show it there.

## Use case

1. A person opens the site and reads on the first screen what Specgate does and
   how to start: from nothing, or on a project with OpenSpec.
2. They see products built with it, a change before and after, what it catches,
   and what was measured, including the exam where it gave no advantage.
3. They open a guide, which looks like the same site, and find another by
   searching.
4. Someone who wants the detail opens one page with the two exams, where each
   control runs, the nine controls, and what agents tried against them.
5. Someone with an old link arrives at the same content.

## What moves

| Today, on the landing page | After |
|---|---|
| Figures of the first exam, on the first screen | Section "What we measured" of the landing page, next to the second exam |
| Detail of the two exams | New guide "What was measured" |
| Figures of the trust boundary and of the guard's decision | That guide |
| The nine controls, and what agents tried | That guide |
| The four terminal recordings | The tutorial |
| Projects, harness, comparison with OpenSpec | Stay, rewritten |

## Acceptance criteria

- AC-1: The first screen says what Specgate does and offers the two ways to start.
- AC-2: The landing page tells both exams, the good result and the one with no advantage.
- AC-3: Nothing that REQ-763 and REQ-764 publish today is lost: it is one click from the landing page, in both languages.
- AC-4: English and Spanish have the same sections and the same figures.
- AC-5: No command, version, figure or project on the landing page says something the repository does not.
- AC-6: Links to today's pages and sections still arrive.
- AC-7: The page can be read on a phone, with the keyboard, without animation and without 3D graphics.
- AC-8: No command, option or dependency is added to Specgate, and no new version of the package is needed.

## Open points

- Assumed: the figures of the first exam leave the first screen. They were made on a small project, and the second exam did not repeat them; together in one section they are fairer.
- Assumed: the fonts are still loaded from Google Fonts, as today. Serving them from the site itself would be a change of its own.
- Assumed: the demonstration application whose screenshots the landing page shows is not added to the repository; only its images are. The page says it is a demonstration.
- Assumed: the result of deliberate attempts to deceive Specgate (14 of 16) is published with the version it was measured on, a build before 1.12.0. It is not presented as a result of 1.12.0.
- Assumed: the pages of release candidates get the new look too, and still say they are of a candidate (REQ-400, REQ-401).

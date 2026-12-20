"use strict";

/**
 * Singular rules, owned questions and the required tier (change
 * `brief-checks`, issue #493, ISO/IEC/IEEE 29148).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
import type { TestContext } from "node:test";
import type { CliResult } from "../helpers/cli";
const { checkBrief } = require("../../scripts/draft/brief-check");
const { notSingular } = require("../../packages/core/src/domain/BriefCards");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");

const WHY = "\n## Why\n\nA student finds today's lesson in under 10 seconds.\n";
const QUALITY = "\n## Quality\n\n- reliability: Available 99.5% of each month.\n";

function lingo(o: { rules?: string[]; questions?: string[]; sections?: string } = {}): string {
  const questions = o.questions
    ? `\nQuestions\n${o.questions.map((q) => `- ${q}\n`).join("")}`
    : "";
  return `---
product: Lingo — online lessons for a language school
surfaces: [api, web]
actors:
  - { name: Teacher, surfaces: [api, web] }
  - { name: Student, surfaces: [api, web] }
modules: [courses, lessons]
---

# Lingo
${o.sections ?? WHY + QUALITY}
## Module: courses

Rules
${(o.rules || ["A course holds at most 12 students."]).map((r) => `- ${r}\n`).join("")}
Examples
- The one where a Student joins "Spanish A2", which has 11 students.
${questions}
## Module: lessons

Rules
- A lesson belongs to one course.

Examples
- The one where a Teacher adds "Greetings" to "Spanish A2".
`;
}

type Finding = { code: string; severity: string; target?: string; message: string; line?: number };
const check = (text: string): Finding[] => checkBrief(text, "docs/brief.md");
const only = (found: Finding[], prefix: string) => found.filter((d) => d.code.startsWith(prefix));

function git(dir: string, ...args: string[]) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}

function project(t: TestContext, text: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-checks-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, "spec.md"), "# Spec\n");
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "brief.md"), text);
  git(dir, "init", "-q");
  git(dir, "add", "-A");
  git(dir, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "-m", "start");
  const cli = (...a: string[]): CliResult =>
    spawnSync(process.execPath, [CLI, ...a], {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1" },
    });
  const checked = () => {
    const r = cli("propose", "--from-brief", "--check", "--json");
    return { status: r.status, out: r.stdout };
  };
  return { dir, cli, checked };
}

// ── REQ-908 ───────────────────────────────────────────────────────────────────

const TWO_CONDITIONS = "When a course is full and the term has started, joining is refused.";
const TWO_OBLIGATIONS = "A student must pay before the lesson and must cancel 24 hours ahead.";

test("REQ-908 SCN-908a: two conditions, and two obligations", (t: TestContext) => {
  const text = lingo({ rules: [TWO_CONDITIONS, TWO_OBLIGATIONS] });
  const found = only(check(text), "B21");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity]),
    [
      ["B21_rule_not_singular", "warning"],
      ["B21_rule_not_singular", "warning"],
    ]
  );
  const lines = text.split("\n");
  assert.equal(found[0].line, lines.indexOf(`- ${TWO_CONDITIONS}`) + 1);
  assert.equal(found[1].line, lines.indexOf(`- ${TWO_OBLIGATIONS}`) + 1);
  assert.equal(project(t, text).checked().status, 0);
});

test("REQ-908 SCN-908b: two names joined by and", () => {
  const text = lingo({
    rules: [
      "When a teacher and a student share a lesson, both see its notes.",
      "A course holds at most 12 students.",
    ],
  });
  assert.deepEqual(only(check(text), "B21"), []);
});

test("REQ-908: Spanish, and a rule with attributes is read by its statement", () => {
  assert.equal(
    notSingular("Cuando el curso está lleno y el trimestre ha empezado, se rechaza."),
    true
  );
  assert.equal(notSingular("El alumno debe pagar antes y debe avisar 24 horas antes."), true);
  assert.equal(notSingular("Ana y Luis comparten un curso de 12 plazas."), false);
  assert.equal(notSingular('A course called "Read and write" holds 12 students.'), false);
  const text = lingo({
    rules: [
      "R1 [must] A course holds at most 12 students. — why: rooms are small and teachers must rest",
    ],
  });
  assert.deepEqual(only(check(text), "B21"), []);
});

// ── REQ-909 ───────────────────────────────────────────────────────────────────

test("REQ-909 SCN-909a: a question with its owner and its date", () => {
  const text = lingo({
    questions: [
      "Can a student be in two courses at once? — owner: Head of studies — due: 2026-12-20",
    ],
  });
  assert.deepEqual(only(check(text), "B22"), []);
});

test("REQ-909 SCN-909b: questions missing their owner or their date", (t: TestContext) => {
  const text = lingo({
    questions: [
      "Can a student be in two courses at once?",
      "Is there a waiting list? — owner: Ana",
    ],
  });
  const found = only(check(text), "B22");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity]),
    [
      ["B22_question_unowned", "warning"],
      ["B22_question_unowned", "warning"],
    ]
  );
  assert.match(found[0].message, /owner and due date/);
  assert.match(found[1].message, /due date/);
  assert.match(found[1].message, /has no due date\.$/);
  assert.equal(project(t, text).checked().status, 0);
});

test("REQ-909: Spanish keys", () => {
  const text = lingo({
    questions: [
      "¿Puede un alumno estar en dos cursos? — responsable: Jefa de estudios — fecha: 2026-12-20",
    ],
  });
  assert.deepEqual(only(check(text), "B22"), []);
});

// ── REQ-910 ───────────────────────────────────────────────────────────────────

test("REQ-910 SCN-910a: a brief with neither section does not draft", (t: TestContext) => {
  const text = lingo({ sections: "" });
  const found = only(check(text), "B23");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity]),
    [
      ["B23_no_why", "error"],
      ["B23_no_quality", "error"],
    ]
  );
  for (const d of found)
    assert.doesNotMatch((d as Finding & { fix: string }).fix, /next minor release/);
  const p = project(t, text);
  const r = p.checked();
  assert.equal(r.status, 1);
  assert.match(r.out, /B23_no_why/);
  assert.match(r.out, /B23_no_quality/);
  const d = p.cli("propose", "--from-brief", "courses");
  assert.notEqual(d.status, 0, d.stdout + d.stderr);
  assert.match(d.stdout + d.stderr, /brief_not_ready/);
  assert.ok(!fs.existsSync(path.join(p.dir, "docs", "specs", "changes", "draft-courses")));
});

test("REQ-910 SCN-910b: both sections written, and a section left as a comment", () => {
  assert.deepEqual(only(check(lingo()), "B23"), []);
  const commented = lingo({ sections: WHY + "\n## Quality\n\n<!-- - reliability: 99.5% -->\n" });
  assert.deepEqual(
    only(check(commented), "B23").map((d) => d.code),
    ["B23_no_quality"]
  );
});

test("REQ-910: REQ-601 and REQ-602 report no B14 or B15 for an absent section", () => {
  const text = lingo({ sections: "" });
  assert.deepEqual(only(check(text), "B14"), []);
  assert.deepEqual(only(check(text), "B15"), []);
});

test("REQ-910: pasted notes with no module section get no B23 (REQ-137 keeps working)", () => {
  const notes = `---
product: Lingo — online lessons for a language school
surfaces: [web]
actors:
  - { name: Student, surfaces: [web] }
modules: [courses]
---

Hi, we need students to join courses. A course holds 12 students.
`;
  assert.deepEqual(only(check(notes), "B23"), []);
});

"use strict";

/**
 * Stakeholders, rule attributes, constraints, assumptions and dependencies in
 * the brief (change `brief-stakeholders`, issue #493, ISO/IEC/IEEE 29148).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
import type { TestContext } from "node:test";
import type { CliResult } from "../helpers/cli";
import { withRequiredTier } from "../helpers/required-tier";
const { checkBrief } = require("../../scripts/draft/brief-check");
const {
  briefStakeholders,
  ruleAttributes,
  briefConstraints,
} = require("../../packages/core/src/domain/BriefCards");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");

const FINANCE = "  - { name: Finance, role: sponsor, interest: invoices match the courses sold }";

/** A Lingo brief: extra front matter lines, the courses rules, extra sections. */
function lingo(o: { front?: string[]; rules?: string[]; sections?: string } = {}): string {
  return `---
product: Lingo — online lessons for a language school
surfaces: [api, web]
actors:
  - { name: Teacher, surfaces: [api, web] }
  - { name: Student, surfaces: [api, web] }
${(o.front || []).map((l) => l + "\n").join("")}modules: [courses, lessons]
---

# Lingo

## Module: courses

Rules
${(o.rules || ["A course holds at most 12 students."]).map((r) => `- ${r}\n`).join("")}
Examples
- The one where a Student joins "Spanish A2", which has 11 students.

## Module: lessons

Rules
- A lesson belongs to one course.

Examples
- The one where a Teacher adds "Greetings" to "Spanish A2".
${o.sections || ""}`;
}

type Finding = { code: string; severity: string; target?: string; message: string };
const check = (text: string): Finding[] => checkBrief(text, "docs/brief.md");
const only = (found: Finding[], prefix: string) => found.filter((d) => d.code.startsWith(prefix));

function git(dir: string, ...args: string[]) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}

function project(t: TestContext, text: string | null) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-stakeholders-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, "spec.md"), "# Spec\n");
  if (text !== null) {
    fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs", "brief.md"), withRequiredTier(text));
  }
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
  const guide = (module: string) => {
    const r = cli("propose", "--from-brief", module);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return fs.readFileSync(
      path.join(dir, "docs", "specs", "changes", `draft-${module}`, "DRAFTING.md"),
      "utf8"
    );
  };
  return { dir, cli, checked, guide };
}

// ── REQ-900 ───────────────────────────────────────────────────────────────────

test("REQ-900 SCN-900a: a sponsor and a regulator are not actors", (t: TestContext) => {
  const text = lingo({
    front: [
      "stakeholders:",
      FINANCE,
      "  - { name: Data protection officer, role: regulator, interest: GDPR }",
    ],
  });
  const found = check(text);
  const named = found.filter((d) => /Finance|Data protection officer/.test(d.message));
  assert.deepEqual(named, []);
  assert.deepEqual(
    briefStakeholders(text).map((s: { name: string; role: string }) => [s.name, s.role]),
    [
      ["Finance", "sponsor"],
      ["Data protection officer", "regulator"],
    ]
  );
  const { checked, guide } = project(t, text);
  assert.equal(checked().status, 0);
  const g = guide("courses");
  assert.match(g, /\*\*Teacher\*\*/);
  assert.match(g, /\*\*Student\*\*/);
  assert.doesNotMatch(g, /\*\*Finance\*\* —/);
});

test("REQ-900 SCN-900b: a stakeholder with no role is a warning", (t: TestContext) => {
  const text = lingo({ front: ["stakeholders: [{ name: Legal }]"] });
  const found = only(check(text), "B16");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity, d.target]),
    [["B16_stakeholder_shape", "warning", "Legal"]]
  );
  assert.deepEqual(only(check(text), "brief_"), []);
  const { checked } = project(t, text);
  const r = checked();
  assert.equal(r.status, 0);
  assert.match(r.out, /B16_stakeholder_shape/);
});

test("REQ-900: a brief with no stakeholders gets no B16", () => {
  assert.deepEqual(only(check(lingo()), "B16"), []);
  assert.deepEqual(briefStakeholders(lingo()), []);
});

// ── REQ-901 ───────────────────────────────────────────────────────────────────

test("REQ-901 SCN-901a: the attributes are read and the statement is checked alone", (t: TestContext) => {
  const rule =
    "R1 [must] A course holds at most 12 students. — why: teachers find big groups hard and slow to follow — from: Finance";
  const a = ruleAttributes(rule);
  assert.equal(a.id, "R1");
  assert.equal(a.priority, "must");
  assert.equal(a.statement, "A course holds at most 12 students.");
  assert.equal(a.why, "teachers find big groups hard and slow to follow");
  assert.equal(a.from, "Finance");
  const text = lingo({ front: ["stakeholders:", FINANCE], rules: [rule] });
  const found = check(text);
  assert.deepEqual(only(found, "B16"), []);
  assert.deepEqual(only(found, "B5"), []);
  const { checked } = project(t, text);
  assert.equal(checked().status, 0);
});

test("REQ-901 SCN-901b: an unknown source, an unknown priority and an id used twice", (t: TestContext) => {
  const text = lingo({
    rules: [
      "R1 [must] A course holds at most 12 students. — from: Marketing",
      "R1 [urgent] A course has one teacher.",
    ],
  });
  const found = only(check(text), "B16");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity, d.target]),
    [
      ["B16_rule_source", "warning", "Marketing"],
      ["B16_rule_priority", "warning", "urgent"],
      ["B16_rule_id", "warning", "R1"],
    ]
  );
  const { checked } = project(t, text);
  assert.equal(checked().status, 0);
});

test("REQ-901: an actor is a source; Spanish keys and priorities; a plain rule is untouched", () => {
  const text = lingo({
    rules: [
      "R2 [debe] Un curso tiene un profesor. — por qué: lo pide la escuela — fuente: Teacher",
    ],
  });
  assert.deepEqual(only(check(text), "B16"), []);
  const a = ruleAttributes(
    "R2 [debe] Un curso tiene un profesor. — por qué: lo pide la escuela — fuente: Teacher"
  );
  assert.equal(a.priority, "debe");
  assert.equal(a.why, "lo pide la escuela");
  assert.equal(a.from, "Teacher");
  const plain = ruleAttributes("A course — the main one — holds 12 students.");
  assert.equal(plain.statement, "A course — the main one — holds 12 students.");
  assert.equal(plain.id, undefined);
  assert.equal(plain.priority, undefined);
});

// ── REQ-902 ───────────────────────────────────────────────────────────────────

test("REQ-902 SCN-902a: the attributes are handed to the draft", (t: TestContext) => {
  const text = lingo({
    front: ["stakeholders:", FINANCE],
    rules: [
      "R1 [must] A course holds at most 12 students. — why: the rooms seat 12 — from: Finance",
    ],
  });
  const g = project(t, text).guide("courses");
  assert.match(g, /R1/);
  assert.match(g, /priority=must/);
  assert.match(g, /source="Finance"/);
  assert.match(g, /the rooms seat 12/);
  assert.match(g, /Finance — sponsor/);
  assert.match(g, /> Why:/);
});

test("REQ-902 SCN-902b: a brief without attributes drafts as before", (t: TestContext) => {
  const g = project(t, lingo()).guide("courses");
  assert.doesNotMatch(g, /Rule attributes/);
  assert.doesNotMatch(g, /Stakeholders/);
});

// ── REQ-903 ───────────────────────────────────────────────────────────────────

const CONTEXT = `
## Constraints

- The school's servers run Spring Boot.
- GDPR applies to every student's data.

## Assumptions

- Every student has an email address.

## Dependencies

- The school's payment provider is live before June.
`;

test("REQ-903 SCN-903a: the three sections reach every draft", (t: TestContext) => {
  const text = lingo({ sections: CONTEXT });
  const c = briefConstraints(text);
  assert.deepEqual(
    c.constraints.map((x: { text: string }) => x.text),
    ["The school's servers run Spring Boot.", "GDPR applies to every student's data."]
  );
  assert.deepEqual(
    c.assumptions.map((x: { text: string }) => x.text),
    ["Every student has an email address."]
  );
  assert.deepEqual(
    c.dependencies.map((x: { text: string }) => x.text),
    ["The school's payment provider is live before June."]
  );
  const before = check(lingo()).map((d) => d.code);
  assert.deepEqual(
    check(text).map((d) => d.code),
    before
  );
  const p = project(t, text);
  assert.equal(p.checked().status, 0);
  for (const module of ["courses", "lessons"]) {
    const g = p.guide(module);
    for (const line of [
      "The school's servers run Spring Boot.",
      "GDPR applies to every student's data.",
      "Every student has an email address.",
      "The school's payment provider is live before June.",
    ]) {
      assert.ok(g.includes(line), `${module}: ${line}`);
    }
  }
});

test("REQ-903: Spanish headings are read", () => {
  const c = briefConstraints(
    "## Restricciones\n\n- RGPD.\n\n## Supuestos\n\n- A.\n\n## Dependencias\n\n- D.\n"
  );
  assert.equal(c.constraints.length, 1);
  assert.equal(c.assumptions.length, 1);
  assert.equal(c.dependencies.length, 1);
});

test("REQ-903 SCN-903b: the new brief shows them as comments", (t: TestContext) => {
  const { dir, cli, checked } = project(t, null);
  const w = cli("propose", "--from-brief", "--new-brief");
  assert.equal(w.status, 0, w.stdout + w.stderr);
  const text = fs.readFileSync(path.join(dir, "docs", "brief.md"), "utf8");
  assert.match(text, /^# stakeholders:/m);
  assert.match(text, /<!--[^>]*## Constraints/);
  assert.match(text, /<!--[^>]*## Assumptions/);
  assert.match(text, /<!--[^>]*## Dependencies/);
  assert.match(text, /R1 \[must\][^\n]*— why:[^\n]*— from:/);
  assert.deepEqual(briefStakeholders(text), []);
  assert.doesNotMatch(checked().out, /B16_/);
});

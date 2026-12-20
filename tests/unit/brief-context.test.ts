"use strict";

/**
 * Integrations, data and privacy, risks and document control in the brief
 * (change `brief-context`, issue #493).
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
  briefDocumentControl,
  briefIntegrations,
  briefData,
  briefRisks,
} = require("../../packages/core/src/domain/BriefCards");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");

function lingo(o: { front?: string[]; sections?: string } = {}): string {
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
- A course holds at most 12 students.

Examples
- The one where a Student joins "Spanish A2", which has 11 students.

## Module: lessons

Rules
- A lesson belongs to one course.

Examples
- The one where a Teacher adds "Greetings" to "Spanish A2".
${o.sections || ""}`;
}

const section = (heading: string, ...items: string[]) =>
  `\n## ${heading}\n\n${items.map((i) => `- ${i}\n`).join("")}`;

type Finding = { code: string; severity: string; target?: string; message: string };
const check = (text: string): Finding[] => checkBrief(text, "docs/brief.md");
const only = (found: Finding[], prefix: string) => found.filter((d) => d.code.startsWith(prefix));

function git(dir: string, ...args: string[]) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}

function project(t: TestContext, text: string | null) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-context-"));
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

// ── REQ-904 ───────────────────────────────────────────────────────────────────

const STRIPE = "Stripe — direction: out — protocol: REST — owner: Finance";

test("REQ-904 SCN-904a: a complete integration reaches every draft", (t: TestContext) => {
  const text = lingo({ sections: section("Integrations", STRIPE) });
  const [i] = briefIntegrations(text);
  assert.equal(i.system, "Stripe");
  assert.equal(i.direction, "out");
  assert.equal(i.protocol, "REST");
  assert.equal(i.owner, "Finance");
  assert.deepEqual(only(check(text), "B17"), []);
  const p = project(t, text);
  assert.equal(p.checked().status, 0);
  for (const module of ["courses", "lessons"]) {
    assert.ok(p.guide(module).includes(STRIPE), module);
  }
});

test("REQ-904 SCN-904b: an incomplete integration and an unknown direction", (t: TestContext) => {
  const text = lingo({
    sections: section("Integrations", "School register — direction: sideways"),
  });
  const found = only(check(text), "B17");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity]),
    [
      ["B17_integration_direction", "warning"],
      ["B17_integration_incomplete", "warning"],
    ]
  );
  assert.equal(found[0].target, "sideways");
  assert.match(found[1].message, /protocol/);
  assert.match(found[1].message, /owner/);
  assert.equal(project(t, text).checked().status, 0);
});

test("REQ-904: Spanish keys and heading", () => {
  const text = lingo({
    sections: section(
      "Integraciones",
      "Registro escolar — dirección: entrada — protocolo: SFTP — responsable: Secretaría"
    ),
  });
  assert.deepEqual(only(check(text), "B17"), []);
  assert.equal(briefIntegrations(text)[0].owner, "Secretaría");
});

// ── REQ-905 ───────────────────────────────────────────────────────────────────

test("REQ-905 SCN-905a: classified data with its retention reaches the drafts", (t: TestContext) => {
  const entry = "A student's email — class: personal — retention: 2 years after the last lesson";
  const text = lingo({ sections: section("Data and privacy", entry) });
  const [d] = briefData(text);
  assert.equal(d.data, "A student's email");
  assert.equal(d.classification, "personal");
  assert.equal(d.retention, "2 years after the last lesson");
  assert.deepEqual(only(check(text), "B18"), []);
  const p = project(t, text);
  assert.equal(p.checked().status, 0);
  assert.ok(p.guide("courses").includes(entry));
});

test("REQ-905 SCN-905b: personal data kept with no retention, and an unknown class", (t: TestContext) => {
  const text = lingo({
    sections: section(
      "Data and privacy",
      "A student's address — class: personal",
      "Lesson notes — class: secret — retention: forever"
    ),
  });
  const found = only(check(text), "B18");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity, d.target]),
    [
      ["B18_data_retention", "warning", "A student's address"],
      ["B18_data_class", "warning", "secret"],
    ]
  );
  assert.equal(project(t, text).checked().status, 0);
});

test("REQ-905: sensitive data needs a number in its retention; Spanish keys", () => {
  const text = lingo({
    sections: section(
      "Datos y privacidad",
      "Salud del alumno — clase: sensible — retención: hasta que se borre"
    ),
  });
  assert.deepEqual(
    only(check(text), "B18").map((d) => d.code),
    ["B18_data_retention"]
  );
});

// ── REQ-906 ───────────────────────────────────────────────────────────────────

test("REQ-906 SCN-906a: a complete risk", () => {
  const text = lingo({
    sections: section(
      "Risks",
      "The payment provider is late — likelihood: medium — impact: high — mitigation: courses open without payment for 1 month"
    ),
  });
  assert.deepEqual(only(check(text), "B19"), []);
  const [r] = briefRisks(text);
  assert.equal(r.risk, "The payment provider is late");
  assert.equal(r.mitigation, "courses open without payment for 1 month");
});

test("REQ-906 SCN-906b: a risk with no impact and no mitigation", (t: TestContext) => {
  const text = lingo({ sections: section("Risks", "Teachers do not adopt it — likelihood: high") });
  const found = only(check(text), "B19");
  assert.deepEqual(
    found.map((d) => [d.code, d.severity]),
    [["B19_risk_incomplete", "warning"]]
  );
  assert.match(found[0].message, /impact/);
  assert.match(found[0].message, /mitigation/);
  assert.doesNotMatch(found[0].message, /likelihood/);
  assert.equal(project(t, text).checked().status, 0);
});

// ── REQ-907 ───────────────────────────────────────────────────────────────────

test("REQ-907 SCN-907a: an approved brief with its approvers", () => {
  const text = lingo({
    front: ["version: 1.2", "status: approved", "approved_by: [Finance, Head of studies]"],
  });
  assert.deepEqual(only(check(text), "B20"), []);
  assert.deepEqual(briefDocumentControl(text), {
    version: "1.2",
    status: "approved",
    approvedBy: ["Finance", "Head of studies"],
  });
});

test("REQ-907 SCN-907b: an unknown status, and an approval with no approver", (t: TestContext) => {
  const unknown = lingo({ front: ["status: final"] });
  const unsigned = lingo({ front: ["status: approved"] });
  assert.deepEqual(
    only(check(unknown), "B20").map((d) => [d.code, d.severity]),
    [["B20_status", "warning"]]
  );
  assert.deepEqual(
    only(check(unsigned), "B20").map((d) => [d.code, d.severity]),
    [["B20_approved_by", "warning"]]
  );
  assert.equal(project(t, unknown).checked().status, 0);
  assert.equal(project(t, unsigned).checked().status, 0);
});

test("REQ-907: no fields, no finding; Spanish status", () => {
  assert.deepEqual(only(check(lingo()), "B20"), []);
  assert.deepEqual(briefDocumentControl(lingo()), { approvedBy: [] });
  assert.deepEqual(
    only(check(lingo({ front: ["status: aprobado", "approved_by: Dirección"] })), "B20"),
    []
  );
});

test("REQ-907 SCN-907c: the new brief shows them as comments", (t: TestContext) => {
  const { dir, cli, checked } = project(t, null);
  const w = cli("propose", "--from-brief", "--new-brief");
  assert.equal(w.status, 0, w.stdout + w.stderr);
  const text = fs.readFileSync(path.join(dir, "docs", "brief.md"), "utf8");
  assert.match(text, /^# version:/m);
  assert.match(text, /^# status:/m);
  assert.match(text, /^# approved_by:/m);
  assert.match(text, /<!--[^>]*## Integrations/);
  assert.match(text, /<!--[^>]*## Data and privacy/);
  assert.match(text, /<!--[^>]*## Risks/);
  assert.deepEqual(briefIntegrations(text), []);
  assert.doesNotMatch(checked().out, /B1[789]_|B20_/);
});

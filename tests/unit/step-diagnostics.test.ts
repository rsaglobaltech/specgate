"use strict";

/** step-diagnostics REQ-970, REQ-971: steps under a comment are read, and one that is not read says why. */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const { parseDelta, parseSpec } = require("../../packages/core/src/domain/SpecParser");
const { applyDelta, validateDelta } = require("../../scripts/change/delta");
const { buildInstructions } = require("../../scripts/change/instructions");

const CLI = path.resolve(__dirname, "../../../bin/specgate.js");
const TEMPLATES = path.resolve(__dirname, "../../../templates");
const STEPS = "- GIVEN a user\n- WHEN they enter\n- THEN they see hello";

const deltaWith = (body: string) => `# Delta — greeting

## ADDED Requirements

### Requirement: REQ-050 — Hello

The system SHALL greet the user.

<!-- specgate:trace kind=functional actor=User uc=UC-001 feature=features/greeting/REQ-050.feature -->

#### Scenario: SCN-050a — A user enters

${body}
`;
const stepsOf = (delta: string) => parseDelta(delta).added[0].scenarios[0].steps;

/** A project whose only open change holds this delta; what `change validate` says of it. */
function findings(body: string): Array<{ code: string; message: string; fix?: string }> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "steps-"));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [CLI, ...args], { cwd: root, encoding: "utf8" });
  try {
    fs.mkdirSync(path.join(root, "docs/specs"), { recursive: true });
    fs.writeFileSync(path.join(root, "spec.md"), "# Spec\n");
    fs.writeFileSync(
      path.join(root, "docs/specs/traceability.md"),
      "# Traceability Matrix\n\n| Requirement | Scenario ID | Feature file | Use Case | Command/Query | Aggregate | Event | Technical artifact | Test artifact | Status |\n|---|---|---|---|---|---|---|---|---|---|\n"
    );
    const made = run("change", "new", "hello", "--capability", "greeting", "--json");
    assert.equal(made.status, 0, made.stdout + made.stderr);
    fs.writeFileSync(
      path.join(root, "docs/specs/changes/hello/specs/greeting/spec.md"),
      deltaWith(body)
    );
    const r = run("change", "validate", "hello", "--json");
    const all: Array<{ code: string; message: string; fix?: string }> = [];
    const walk = (x: any): void => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === "object") {
        if (typeof x.code === "string" && typeof x.message === "string") all.push(x);
        else Object.values(x).forEach(walk);
      }
    };
    walk(JSON.parse(r.stdout));
    return all;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test("REQ-970 SCN-970a: a comment under the scenario's title", () => {
  const delta = deltaWith(`<!-- SCN-050a -->\n\n${STEPS}`);
  assert.equal(stepsOf(delta).length, 3);
  assert.deepEqual(validateDelta(delta).diagnostics, []);
});

test("REQ-970 SCN-970b: a comment of several lines, between two steps", () => {
  const delta = deltaWith(
    "- GIVEN a user\n<!-- why:\n- WHEN this is not a step\n-->\n- WHEN they enter\n- THEN they see hello"
  );
  assert.deepEqual(stepsOf(delta), ["GIVEN a user", "WHEN they enter", "THEN they see hello"]);
});

test("REQ-970 SCN-970c: archiving keeps the steps and the comment", () => {
  const { markdown } = applyDelta(null, deltaWith(`<!-- SCN-050a -->\n${STEPS}`), {
    capability: "greeting",
  });
  assert.equal(parseSpec(markdown).requirements[0].scenarios[0].steps.length, 3);
  assert.match(markdown, /<!-- SCN-050a -->/);
});

test("REQ-970: what is not a comment reads as before", () => {
  const prose = parseDelta(deltaWith(`${STEPS}\n\nA note.\n- not a step`)).added[0];
  assert.equal(prose.scenarios[0].steps.length, 3);
  assert.match(prose.text, /A note\.\n- not a step/);
  // A comment nobody closed must not swallow the next scenario.
  const open = parseDelta(
    deltaWith(`${STEPS}\n<!-- left open\n\n#### Scenario: SCN-050b — Another\n\n${STEPS}`)
  ).added[0];
  assert.equal(open.scenarios.length, 2);
  // A trace comment under a scenario still belongs to its requirement.
  const trace = parseDelta(deltaWith(`<!-- specgate:trace cmd=CMD-001 -->\n${STEPS}`)).added[0];
  assert.equal(trace.trace.cmd, "CMD-001");
  assert.equal(trace.scenarios[0].steps.length, 3);
});

test("REQ-971 SCN-971a: keywords in bold", () => {
  const found = findings("- **GIVEN** a user\n- **WHEN** they enter\n- **THEN** they see hello");
  const blocking = found.filter((d) => d.code === "change_not_approvable");
  assert.equal(blocking.length, 1, JSON.stringify(found, null, 1));
  assert.match(blocking[0].message, /bold/);
  assert.match(blocking[0].fix || "", /`- GIVEN …`.*without the bold/);
  assert.doesNotMatch(JSON.stringify(found), /no When step|no Then step|Cucumber/);
});

test("REQ-971: one step in bold among plain ones is named too", () => {
  const found = findings("- GIVEN a user\n- **WHEN** they enter\n- THEN they see hello");
  assert.ok(
    found.some((d) => d.code === "scenario_not_gherkin" && /bold/.test(d.message)),
    JSON.stringify(found, null, 1)
  );
});

test("REQ-971 SCN-971b: a scenario with no steps is said once", () => {
  const found = findings("They see hello.").filter((d) => /step|SCN-050a/i.test(d.message));
  assert.deepEqual(
    found.map((d) => d.code),
    ["scenario_without_steps"],
    JSON.stringify(found, null, 1)
  );
});

test("REQ-971 SCN-971c: what stops the approval says what to change", () => {
  const found = findings("- GIVEN a user\n- THEN they see hello");
  const when = found.find((d) => /no When step/.test(d.message));
  assert.equal(when?.code, "change_not_approvable", JSON.stringify(found, null, 1));
  assert.match(when?.fix || "", /Add a `When` step/);
});

test("REQ-971: the rule about bold says what validation does", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "steps-"));
  fs.mkdirSync(path.join(root, "docs/specs/changes/hello"), { recursive: true });
  const rule = buildInstructions(root, "specs", "hello", TEMPLATES).rules.find((r: string) =>
    r.includes("scenario_not_gherkin")
  );
  assert.match(rule, /change approve/);
  fs.rmSync(root, { recursive: true, force: true });
});

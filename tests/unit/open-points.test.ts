/**
 * REQ-1005, REQ-1006 — a proposal says what its request leaves open, and
 * whoever approves it is shown what was assumed (specgate-bench SG-25).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as path from "node:path";
import { newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import { openPointsOf, openPointsWritten } from "../../packages/core/src/domain/OpenPoints";
import { isUntouchedLayer, templateDiscover } from "../../packages/core/src/domain/ChangeLayers";

const DELTA =
  "# Delta — sms\n\n## ADDED Requirements\n\n### Requirement: REQ-031 — Send the same code again\n\n" +
  "The system SHALL send the last code again while it can still be used.\n\n" +
  "#### Scenario: SCN-031a — Asking again for a code that is still valid\n\n" +
  "- GIVEN a person who asked for a code a minute ago\n- WHEN the person asks for a code again\n- THEN the person receives the same code\n\n" +
  "<!-- specgate:trace status=Draft actor=Customer kind=functional -->\n";

const DISCOVER = "docs/specs/changes/resend/discover.md";

/** The proposal `resend`, its discover.md written with `points` where the template leaves its section. */
function proposal(
  points: string | null,
  body: (run: (...a: string[]) => Run, dir: string) => void
) {
  const dir = newProject("sg-points-");
  const run = (...args: string[]): Run => {
    const r = runCli([...args, "--project-dir", dir]);
    return { status: r.status, out: r.stdout + r.stderr, stdout: r.stdout };
  };
  try {
    assert.equal(run("propose", "resend", "--capability", "sms").status, 0);
    write(dir, "docs/specs/changes/resend/specs/sms/spec.md", DELTA);
    const scaffold = fs.readFileSync(path.join(dir, DISCOVER), "utf8");
    assert.match(scaffold, /^## Open points$/m, "propose writes the section");
    const written = scaffold.replace("- AC-1:", "- AC-1: The first message works.");
    const cut = written.indexOf("## Open points");
    write(
      dir,
      DISCOVER,
      points === null ? written.slice(0, cut) : points === "" ? written : `${written}\n${points}\n`
    );
    body(run, dir);
  } finally {
    removeProject(dir);
  }
}
interface Run {
  status: number | null;
  out: string;
  stdout: string;
}
const approved = (dir: string) =>
  /^approved:\s*\d/m.test(
    fs.readFileSync(path.join(dir, "docs/specs/changes/resend/change.yaml"), "utf8")
  );

test("REQ-1005 SCN-1005a: the section as the template left it is not approved", () =>
  proposal("", (run, dir) => {
    const r = run("change", "approve", "resend");
    assert.notEqual(r.status, 0);
    assert.match(r.out, /discover\.md of resend has its open points empty/);
    assert.match(r.out, /- Assumed:/);
    assert.ok(!approved(dir));
    const v = run("change", "validate", "resend");
    assert.notEqual(v.status, 0);
    assert.match(v.out, /open_points_unwritten/);
  }));

test("REQ-1005: words with no question, assumption or reason do not write it", () =>
  proposal("- None\n- Assumed:\n- to be seen", (run, dir) => {
    assert.notEqual(run("change", "approve", "resend").status, 0);
    assert.ok(!approved(dir));
  }));

test("REQ-1005 SCN-1005b: a change opened before this is approved, with a warning", () =>
  proposal(null, (run, dir) => {
    const v = run("change", "validate", "resend");
    assert.equal(v.status, 0, v.out);
    assert.match(v.out, /open_points_unwritten/);
    assert.equal(run("change", "validate", "resend", "--strict").status, 0, "as valid as it was");
    const r = run("change", "approve", "resend");
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /open_points_unwritten/);
    assert.ok(approved(dir));
  }));

test("REQ-1005 SCN-1005c: a discover.md nobody wrote is approved as before, and said", () => {
  const dir = newProject("sg-points-");
  try {
    const run = (...args: string[]) => runCli([...args, "--project-dir", dir]);
    assert.equal(run("propose", "resend", "--capability", "sms").status, 0);
    write(dir, "docs/specs/changes/resend/specs/sms/spec.md", DELTA);
    assert.match(run("change", "validate", "resend").stdout, /open_points_unwritten/);
    const r = run("change", "approve", "resend");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /open_points_unwritten/);
    assert.ok(approved(dir));
  } finally {
    removeProject(dir);
  }
});

test("REQ-1005: the agent is told where, with the rule that refuses it", () =>
  proposal("", (run) => {
    const r = run("change", "instructions", "discover", "resend", "--json");
    assert.match(r.stdout, /## Open points/);
    assert.match(r.stdout, /open_points_unwritten/);
  }));

test("REQ-1006 SCN-1006a: a question with no answer is not approved", () =>
  proposal("- Q: Does asking again extend how long the code is valid?", (run, dir) => {
    const r = run("change", "approve", "resend");
    assert.notEqual(r.status, 0);
    assert.match(r.out, /Does asking again extend how long the code is valid\?/);
    assert.ok(!approved(dir));
    write(
      dir,
      DISCOVER,
      fs.readFileSync(path.join(dir, DISCOVER), "utf8").replace("valid?", "valid? → Yes.")
    );
    const again = run("change", "approve", "resend");
    assert.equal(again.status, 0, again.out);
    assert.match(again.out, /Asked: Does asking again .* → Yes\./);
  }));

test("REQ-1006 SCN-1006b: an assumption is shown to whoever approves", () =>
  proposal("- Assumed: a repeated code keeps\n  its wrong attempts", (run, dir) => {
    const r = run("change", "approve", "resend");
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /Assumed: a repeated code keeps its wrong attempts/);
    assert.ok(r.out.indexOf("Assumed:") < r.out.indexOf("approved on"), "before it says approved");
    assert.ok(approved(dir));
  }));

test("REQ-1006: that nothing is open is shown too, and given in --json", () =>
  proposal("- None: the request says it all", (run) => {
    const r = run("change", "approve", "resend", "--json");
    assert.equal(r.status, 0, r.out);
    assert.equal(JSON.parse(r.stdout).approve.openPoints.none, "the request says it all");
  }));

test("REQ-1005: the section is read as people write it", () => {
  const p = openPointsOf(
    "## Puntos abiertos\n\n- **Q1:** Who pays?\n  And when? -> The buyer\n* Assumed: x: y\nloose words\n\n## Next\n- Q: not here\n"
  );
  assert.deepEqual(p.questions, [{ text: "Who pays? And when?", answer: "The buyer" }]);
  assert.deepEqual(p.assumed, ["x: y loose words"]);
  assert.ok(openPointsWritten(p));
  assert.equal(openPointsOf("## Context\n").present, false);
  assert.ok(
    !openPointsWritten(openPointsOf(templateDiscover("a"))),
    "its comment is not an answer"
  );
});

test("REQ-1005: a discover.md scaffolded by an earlier version is still not written", () => {
  const old = templateDiscover("a").split("\n## Open points")[0];
  assert.ok(isUntouchedLayer("discover", old, "a"));
  assert.ok(isUntouchedLayer("discover", templateDiscover("a"), "a"));
});

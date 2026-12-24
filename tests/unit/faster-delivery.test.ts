/**
 * faster-delivery: what made an agent with Specgate two to five times slower
 * per change in the complex-project exam — documents a small change does not
 * need (REQ-965), instructions one artefact at a time and refused with several
 * changes open (REQ-966), the same suite run again on the same code (REQ-967),
 * and the delivered scenarios run one requirement at a time (REQ-968).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as path from "node:path";
import { git, newProject, removeProject, specRequirement, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import { edit, project, runs } from "../helpers/affected-project";
import { runScenariosTogether } from "../../scripts/lib/scenario-runs";

const json = (r: { stdout: string }) => JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));

/** A spec-driven git project with the capability utm. */
function utm(): string {
  const dir = newProject("sg-faster-");
  specRequirement(dir, "REQ-001", "Keep out of a geofence", "status=Implemented");
  write(dir, "docs/specs/capabilities/utm/spec.md", "# utm\n\n## Requirements\n");
  assert.equal(git(dir, "init", "-q", "-b", "main").status, 0);
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "seed");
  return dir;
}

const sg = (dir: string, ...args: string[]) => runCli([...args, "--project-dir", dir]);

test("REQ-965 SCN-965a: a lite change — its story and its delta, no design or tasks, and no finding about it", () => {
  const dir = utm();
  try {
    const r = sg(dir, "propose", "tiny-tweak", "--capability", "utm");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    // The brake the layers used to be is said: a person approves, and no code before.
    assert.match(r.stdout, /specgate change approve tiny-tweak/);
    assert.match(r.stdout, /no code before/);
    const change = path.join(dir, "docs/specs/changes/tiny-tweak");
    assert.ok(fs.existsSync(path.join(change, "change.yaml")));
    assert.ok(fs.existsSync(path.join(change, "discover.md")));
    assert.ok(fs.existsSync(path.join(change, "specs/utm/spec.md")));
    assert.ok(!fs.existsSync(path.join(change, "design.md")));
    assert.ok(!fs.existsSync(path.join(change, "tasks.md")));
    const v = sg(dir, "change", "validate", "tiny-tweak", "--json");
    assert.doesNotMatch(v.stdout, /layer_no_design/);
    const status = json(sg(dir, "change", "status", "tiny-tweak", "--json"));
    const states = JSON.stringify(status);
    assert.match(states, /"id":"design"[^}]*"status":"skipped"/);
    assert.match(states, /"id":"tasks"[^}]*"status":"skipped"/);
  } finally {
    removeProject(dir);
  }
});

test("REQ-965 SCN-965b: a full change — design and tasks besides the story and the delta", () => {
  const dir = utm();
  try {
    const r = sg(dir, "propose", "big-one", "--capability", "utm", "--full");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const change = path.join(dir, "docs/specs/changes/big-one");
    for (const f of ["discover.md", "design.md", "tasks.md", "specs/utm/spec.md"]) {
      assert.ok(fs.existsSync(path.join(change, f)), f);
    }
  } finally {
    removeProject(dir);
  }
});

test("REQ-966 SCN-966a: no artefact named — every instruction of the only open change, in one answer", () => {
  const dir = utm();
  try {
    assert.equal(sg(dir, "propose", "tiny-tweak", "--capability", "utm").status, 0);
    const r = sg(dir, "change", "instructions", "--json");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const all = json(r).all as { artifact: string; change: string }[];
    assert.deepEqual(
      all.map((i) => i.artifact),
      ["discover", "specs", "apply"]
    );
    assert.ok(all.every((i) => i.change === "tiny-tweak"));
    // Naming only the change says the same.
    const byId = json(sg(dir, "change", "instructions", "tiny-tweak", "--json")).all;
    assert.deepEqual(byId, all);
  } finally {
    removeProject(dir);
  }
});

test("REQ-966 SCN-966b: several changes open — the one not yet delivered", () => {
  const dir = utm();
  try {
    assert.equal(sg(dir, "propose", "old-one", "--capability", "utm").status, 0);
    assert.equal(sg(dir, "propose", "new-one", "--capability", "utm").status, 0);
    // old-one's requirement is applied; new-one's is not.
    const old = path.join(dir, "docs/specs/changes/old-one/specs/utm/spec.md");
    fs.writeFileSync(
      old,
      "# Delta — utm\n\n## ADDED Requirements\n\n### Requirement: REQ-002 — Old\n\nThe system SHALL keep out.\n\n<!-- specgate:trace status=Implemented -->\n"
    );
    const fresh = path.join(dir, "docs/specs/changes/new-one/specs/utm/spec.md");
    fs.writeFileSync(
      fresh,
      "# Delta — utm\n\n## ADDED Requirements\n\n### Requirement: REQ-003 — New\n\nThe system SHALL warn.\n\n<!-- specgate:trace status=Draft -->\n"
    );
    // old-one written last: the choice is not by date when one alone is undelivered.
    const later = new Date(Date.now() + 60_000);
    fs.utimesSync(old, later, later);
    const r = sg(dir, "change", "instructions", "specs", "--json");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(json(r).instructions.change, "new-one");
  } finally {
    removeProject(dir);
  }
});

test("REQ-966 SCN-966c: proposal in a layered change — the instructions for discover", () => {
  const dir = utm();
  try {
    assert.equal(sg(dir, "propose", "tiny-tweak", "--capability", "utm").status, 0);
    const r = sg(dir, "change", "instructions", "proposal", "--json");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(json(r).instructions.artifact, "discover");
  } finally {
    removeProject(dir);
  }
});

function check(dir: string, ...flags: string[]) {
  const r = runCli(["check", dir, "--json", ...flags]);
  const doc = json(r);
  return {
    status: r.status,
    doc,
    tests: doc.stages?.find((s: { stage: string }) => s.stage === "tests"),
  };
}

test("REQ-967 SCN-967a SCN-967b: a change's document edited — not run again; the code edited — run; --no-cache — run", () => {
  const dir = project();
  try {
    write(dir, "docs/specs/changes/w/discover.md", "# Discover: w\n");
    const first = check(dir);
    assert.equal(first.status, 0, JSON.stringify(first.doc.status));
    assert.equal(runs(dir).length, 1);
    assert.ok(fs.existsSync(path.join(dir, ".git", "specgate", "suite-cache.json")));

    edit(dir, "docs/specs/changes/w/discover.md", "\nMore of the story.\n");
    const second = check(dir);
    assert.equal(second.status, 0);
    assert.equal(runs(dir).length, 1, "the suite did not run again");
    assert.equal(second.tests.result, "passed");
    assert.deepEqual(second.doc.selection.cached, ["(the whole suite)"]);
    assert.ok(second.doc.status.some((d: { code: string }) => d.code === "suite_cached"));

    edit(dir, "src/one.js", "exports.again = 1;\n");
    check(dir);
    assert.equal(runs(dir).length, 2, "code changed: it ran");

    check(dir, "--no-cache");
    assert.equal(runs(dir).length, 3, "--no-cache: it ran");
  } finally {
    removeProject(dir);
  }
});

test("REQ-967 SCN-967c: a failed run keeps nothing — the same code runs the suite again", () => {
  const dir = project();
  try {
    edit(dir, "run-tests.js", "process.exitCode = 1;\n");
    assert.notEqual(check(dir).status, 0);
    assert.notEqual(check(dir).status, 0);
    assert.equal(runs(dir).length, 2);
  } finally {
    removeProject(dir);
  }
});

test("REQ-968 SCN-968a: three delivered requirements — one run, their tags joined by or", () => {
  const dir = newProject("sg-scenarios-");
  try {
    write(
      dir,
      "bdd.js",
      'require("fs").appendFileSync("bdd.log", process.argv[2] + "\\n"); process.exit(0);\n'
    );
    const r = runScenariosTogether(dir, ["REQ-001", "REQ-002", "REQ-003"], 'node bdd.js "{tags}"');
    assert.deepEqual(r && r.ok, true);
    assert.deepEqual(fs.readFileSync(path.join(dir, "bdd.log"), "utf8").trim().split("\n"), [
      "@REQ-001 or @REQ-002 or @REQ-003",
    ]);
    // One requirement, or a command that cannot take an expression: not together.
    assert.equal(runScenariosTogether(dir, ["REQ-001"], 'node bdd.js "{tags}"'), null);
    assert.equal(runScenariosTogether(dir, ["REQ-001", "REQ-002"], "node bdd.js"), null);
  } finally {
    removeProject(dir);
  }
});

test("REQ-968 SCN-968b: the run together fails — it says so, so the gate runs them one by one", () => {
  const dir = newProject("sg-scenarios-");
  try {
    write(dir, "bdd.js", 'process.exit(process.argv[2].includes("@REQ-002") ? 1 : 0);\n');
    const r = runScenariosTogether(dir, ["REQ-001", "REQ-002", "REQ-003"], 'node bdd.js "{tags}"');
    assert.deepEqual(r && r.ok, false);
  } finally {
    removeProject(dir);
  }
});

/** REQ-001 and REQ-002 delivered with their features; bdd.js fails the tags in `failing`, and logs each run outside the files the gate fingerprints. */
function deliveredPair(failing: string[]): string {
  const dir = project({
    extraHarness: 'bdd_cmd: "node bdd.js \\"{tags}\\""\n',
  });
  write(
    dir,
    "bdd.js",
    `const tags = process.argv[2];\nrequire("fs").appendFileSync(".specgate/bdd.log", tags + "\\n");\nprocess.exit(${JSON.stringify(failing)}.some((t) => tags.split(" or ").includes(t)) ? 1 : 0);\n`
  );
  write(dir, ".specgate/gate.yaml", "preset: minimal\nbdd: required\n");
  const spec = path.join(dir, "spec.md");
  fs.writeFileSync(
    spec,
    fs.readFileSync(spec, "utf8").replace(/status=Approved/g, "status=Implemented")
  );
  assert.equal(runCli(["matrix", "--project-dir", dir]).status, 0);
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "delivered");
  // On the base too: these tests are not about what a branch changes in the policy (REQ-754).
  const base = git(dir, "branch", "-f", "main");
  assert.equal(base.status, 0, base.stderr);
  return dir;
}

const bddRuns = (dir: string) =>
  fs.readFileSync(path.join(dir, ".specgate/bdd.log"), "utf8").trim().split("\n");

test("REQ-968 SCN-968a: in the gate — the delivered scenarios in one run, then not again on the same code", () => {
  const dir = deliveredPair([]);
  try {
    const first = check(dir);
    assert.equal(first.status, 0, JSON.stringify(first.doc.status));
    assert.deepEqual(bddRuns(dir), ["@REQ-001 or @REQ-002"]);
    assert.equal(check(dir).status, 0);
    assert.deepEqual(bddRuns(dir), ["@REQ-001 or @REQ-002"], "cached the second time");
  } finally {
    removeProject(dir);
  }
});

test("REQ-968 SCN-968b: in the gate — one requirement's scenarios fail, the gate names it only", () => {
  const dir = deliveredPair(["@REQ-002"]);
  try {
    const r = check(dir);
    assert.notEqual(r.status, 0);
    const said = JSON.stringify(r.doc.status);
    assert.match(said, /REQ-002's scenarios did not pass/);
    assert.doesNotMatch(said, /REQ-001's scenarios/);
    assert.deepEqual(bddRuns(dir).slice(0, 3), ["@REQ-001 or @REQ-002", "@REQ-001", "@REQ-002"]);
  } finally {
    removeProject(dir);
  }
});

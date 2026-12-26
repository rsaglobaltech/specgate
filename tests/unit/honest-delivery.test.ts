/**
 * honest-delivery: what let the exam's agents record as delivered work that did
 * not do what was agreed — a case with no test (REQ-977), a skipped test
 * (REQ-978), a run in which no scenario ran (REQ-979), scenarios with no id to
 * name (REQ-980) — and what stopped work that was right: an approval already
 * given (REQ-981) and a scenario runner the project never had (REQ-663).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as path from "node:path";
import {
  cliJson,
  git,
  newProject,
  removeProject,
  specRequirement,
  write,
} from "../helpers/project";
import { runCli } from "../helpers/cli";
import { withoutSkippedTests } from "../../packages/core/src/domain/SkippedTests";
import { scenarioRunKind } from "../../scripts/lib/scenario-runs";
import { bddCommandFor } from "../../scripts/lib/bdd";

// `check` and `validate` take their directory as an argument, the others as an option.
const sg = (dir: string, ...args: string[]) =>
  runCli(/^(check|validate)$/.test(args[0]) ? [...args, dir] : [...args, "--project-dir", dir]);
const read = (dir: string, rel: string) => fs.readFileSync(path.join(dir, rel), "utf8");
const status = (dir: string, id: string) =>
  new RegExp(`## ${id} [\\s\\S]*?status=(\\w+)`).exec(read(dir, "spec.md"))?.[1];
const codes = (doc: { status?: { code: string }[] }) => (doc.status || []).map((d) => d.code);
const passing = (title: string) => `test(${JSON.stringify(title)}, () => assert.ok(true));\n`;
const HEAD = 'const test = require("node:test");\nconst assert = require("node:assert");\n';

/** REQ-031 with the scenarios given, approved and with the tests given. */
function project(tests: Record<string, string>, scenarios = ["SCN-031a", "SCN-031b"]): string {
  const dir = newProject("sg-honest-");
  specRequirement(dir, "REQ-031", "Cancel an order", "status=Approved");
  const cases: Record<string, string> = {
    "SCN-031a": "Cancelling an order not sent yet",
    "SCN-031b": "Refusing to cancel an order already sent",
  };
  write(
    dir,
    "features/orders/cancel.feature",
    "Feature: Cancel an order\n\n" +
      scenarios
        .map(
          (id) =>
            `  @REQ-031 @${id}\n  Scenario: ${cases[id]}\n    Given an order of two items paid by the customer\n    When the customer cancels the order\n    Then the customer reads the outcome of the cancellation\n`
        )
        .join("\n")
  );
  write(dir, "src/cancel.js", "// REQ-031\nexports.cancel = () => true;\n");
  for (const [rel, body] of Object.entries(tests)) write(dir, rel, HEAD + body);
  write(dir, "harness.config.yaml", 'harness_version: 1\ntest_cmd: "node --test"\n');
  assert.equal(sg(dir, "matrix").status, 0);
  return dir;
}

function within(dir: string, body: (dir: string) => void): void {
  try {
    body(dir);
  } finally {
    removeProject(dir);
  }
}

// ── REQ-977 ──────────────────────────────────────────────────────────────────

test("REQ-977 SCN-977a: one case without a test refuses the delivery and is named", () =>
  within(project({ "test/a.test.js": passing("SCN-031a cancels") }), (dir) => {
    const { status: exit, doc } = cliJson(dir, "apply", "REQ-031");
    assert.equal(exit, 1);
    assert.ok(codes(doc).includes("apply_scenario_not_proved"), JSON.stringify(doc));
    const said = JSON.stringify(doc.status);
    assert.match(said, /SCN-031b/);
    assert.doesNotMatch(said, /SCN-031a/);
    assert.equal(status(dir, "REQ-031"), "Approved");
  }));

test("REQ-977 SCN-977b: a test that names only the requirement proves none of its cases", () =>
  within(project({ "test/a.test.js": passing("REQ-031 cancels") }), (dir) => {
    const { status: exit, doc } = cliJson(dir, "apply", "REQ-031");
    assert.equal(exit, 1);
    assert.match(JSON.stringify(doc.status), /SCN-031a.*SCN-031b/);
    // Several at once are judged the same way.
    specRequirement(dir, "REQ-032", "Refund an order", "status=Approved");
    const many = sg(dir, "apply", "REQ-031", "REQ-032");
    assert.match(many.stdout, /apply_scenario_not_proved/);
    assert.equal(status(dir, "REQ-031"), "Approved");
  }));

test("REQ-977 SCN-977c: each case in its own test file is delivered, and the gate reports none uncovered", () =>
  within(
    project({
      "test/a.test.js": passing("SCN-031a cancels"),
      "test/b.test.js": passing("SCN-031b refuses"),
    }),
    (dir) => {
      const r = sg(dir, "apply", "REQ-031");
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.equal(status(dir, "REQ-031"), "Implemented");
      const check = sg(dir, "validate", "--strict");
      assert.doesNotMatch(check.stdout + check.stderr, /scenario_not_covered/);
      assert.equal(check.status, 0, check.stdout + check.stderr);
    }
  ));

test("REQ-977 SCN-977d: a single case is named too, and then it is delivered", () =>
  within(project({ "test/a.test.js": passing("REQ-031 cancels") }, ["SCN-031a"]), (dir) => {
    const refused = sg(dir, "apply", "REQ-031");
    assert.equal(refused.status, 1);
    assert.match(refused.stdout + refused.stderr, /SCN-031a/);
    write(dir, "test/a.test.js", HEAD + passing("SCN-031a cancels"));
    const r = sg(dir, "apply", "REQ-031");
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }));

test("REQ-977 SCN-977e: delivered by hand on a branch, the gate names the case nothing proves", () =>
  within(project({ "test/a.test.js": passing("SCN-031a cancels") }), (dir) => {
    git(dir, "init", "-q", "-b", "main");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "seed");
    git(dir, "checkout", "-qb", "work");
    const spec = path.join(dir, "spec.md");
    fs.writeFileSync(spec, read(dir, "spec.md").replace("status=Approved", "status=Implemented"));
    const r = sg(dir, "check", "--base", "main");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /SCN-031b/);
    // What the base already delivered is not judged again.
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "delivered");
    git(dir, "branch", "-f", "main", "work");
    const later = sg(dir, "check", "--base", "main");
    assert.equal(later.status, 0, later.stdout + later.stderr);
  }));

test("REQ-977: `coverage: off`, and a test= that was on the base, are not refused", () => {
  within(project({ "test/a.test.js": passing("REQ-031 cancels") }), (dir) => {
    write(dir, ".specgate/gate.yaml", "preset: standard\nrules:\n  coverage: off\n");
    const r = sg(dir, "apply", "REQ-031");
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
  within(project({ "test/old.test.js": passing("cancels") }), (dir) => {
    git(dir, "init", "-q", "-b", "main");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "seed");
    git(dir, "checkout", "-qb", "work");
    const point = (file: string) =>
      fs.writeFileSync(
        path.join(dir, "spec.md"),
        read(dir, "spec.md").replace(/status=Approved( test=\S+)?/, `status=Approved test=${file}`)
      );
    write(dir, "test/new.test.js", HEAD + passing("cancels"));
    point("test/new.test.js");
    const fresh = sg(dir, "apply", "REQ-031");
    assert.equal(fresh.status, 1, "a test written on this branch names its cases");
    point("test/old.test.js");
    const old = sg(dir, "apply", "REQ-031");
    assert.equal(old.status, 0, old.stdout + old.stderr);
    assert.match(old.stdout + old.stderr, /SCN-031a/);
  });
});

// ── REQ-978 ──────────────────────────────────────────────────────────────────

test("REQ-978 SCN-978a: the only test is skipped — refused, saying which and where", () =>
  within(
    project({ "test/a.test.js": 'test.skip("REQ-031 SCN-031a cancels", () => {});\n' }, [
      "SCN-031a",
    ]),
    (dir) => {
      const r = sg(dir, "apply", "REQ-031");
      assert.equal(r.status, 1);
      assert.match(r.stdout + r.stderr, /test\/a\.test\.js/);
      assert.match(r.stdout + r.stderr, /skipped/);
    }
  ));

test("REQ-978 SCN-978b: a skipped test beside one that runs does not stop the delivery", () =>
  within(
    project(
      {
        "test/a.test.js":
          passing("SCN-031a cancels") + 'test.skip("SCN-031a cancels twice", () => {});\n',
      },
      ["SCN-031a"]
    ),
    (dir) => {
      const r = sg(dir, "apply", "REQ-031");
      assert.equal(r.status, 0, r.stdout + r.stderr);
    }
  ));

test("REQ-978 SCN-978c: the only test of a delivered requirement is then skipped — the gate fails", () =>
  within(project({ "test/a.test.js": passing("SCN-031a cancels") }, ["SCN-031a"]), (dir) => {
    assert.equal(sg(dir, "apply", "REQ-031").status, 0);
    write(dir, "test/a.test.js", HEAD + 'test("SCN-031a cancels", { skip: true }, () => {});\n');
    const r = sg(dir, "check");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /REQ-031/);
  }));

test("REQ-978: what counts as skipped, by language", () => {
  const gone = (file: string, source: string) =>
    assert.doesNotMatch(withoutSkippedTests(file, source), /SCN-1a/, source);
  const kept = (file: string, source: string) =>
    assert.match(withoutSkippedTests(file, source), /SCN-1a/, source);
  gone("a.test.ts", '// SCN-1a\nit.skip("x", () => { f(")"); });\n');
  gone("a.test.ts", 'it.todo("SCN-1a");');
  gone("a.test.ts", 'xit("SCN-1a", () => {});');
  gone("a.test.ts", 'describe.skip("group", () => { it("SCN-1a", () => {}); });');
  gone("a.test.ts", 'test("SCN-1a", { todo: "later" }, () => {});');
  gone("a.test.ts", 'test("SCN-1a", (t) => { t.skip(); });');
  gone("a.test.js", 'process.exit(0);\ntest("SCN-1a", () => {});');
  gone(
    "ATest.java",
    'class ATest {\n  // SCN-1a\n  @Disabled("later")\n  @Test\n  void a() { x("}"); }\n}'
  );
  gone("ATest.java", "@Disabled\nclass ATest {\n  @Test // SCN-1a\n  void a() {}\n}");
  gone("ATest.kt", "class ATest {\n  @Ignore\n  @Test fun `SCN-1a`() { x() }\n}");
  gone("test_a.py", '@pytest.mark.skip(reason="x")\ndef test_a():\n    """SCN-1a"""\n    pass\n');
  gone("test_a.py", 'import sys\nsys.exit(0)\n\ndef test_a():\n    """SCN-1a"""\n');
  kept("a.test.ts", 'it("SCN-1a", () => {});\nit.skip("other", () => {});');
  kept("a.test.ts", 'test("SCN-1a", { skip: process.platform === "win32" }, () => {});');
  kept("a.test.ts", 'test("SCN-1a", { skip: false }, () => {});');
  kept("a.test.ts", 'test("SCN-1a", () => { if (bad) process.exit(1); });');
  kept("a.test.ts", 'const s = "it.skip(";\nit("SCN-1a", () => {});');
  kept("a.test.js", "if (!ok) process.exit(1); // SCN-1a");
  kept("a.test.ts", 'items.skip(2);\nit("SCN-1a", () => {});');
  kept(
    "ATest.java",
    "class ATest {\n  @Disabled\n  @Test void b() {}\n\n  @Test // SCN-1a\n  void a() {}\n}"
  );
  kept(
    "test_a.py",
    '@pytest.mark.skip\ndef test_b():\n    pass\n\ndef test_a():\n    """SCN-1a"""\n'
  );
});

// ── REQ-979 ──────────────────────────────────────────────────────────────────

/** `bdd: required` with a command, and stand-ins for the tools it runs on the PATH. */
function bddProject(
  cmd: string,
  tools: Record<string, string>,
  extra: Record<string, string> = {}
) {
  const dir = project({ "test/a.test.js": passing("REQ-031 cancels") }, ["SCN-031a"]);
  write(dir, ".specgate/gate.yaml", "preset: standard\nbdd: required\n");
  write(
    dir,
    "harness.config.yaml",
    `harness_version: 1\ntest_cmd: "node --test test/"\nbdd_cmd: '${cmd}'\n`
  );
  for (const [rel, text] of Object.entries(extra)) write(dir, rel, text);
  const bin = path.join(dir, "tools");
  for (const [name, script] of Object.entries(tools)) {
    write(dir, `tools/${name}`, `#!/bin/sh\n${script}\n`);
    fs.chmodSync(path.join(bin, name), 0o755);
    // Windows finds a command by its extension, and would run the real tool otherwise.
    write(dir, `tools/${name}.cmd`, `@sh "%~dp0${name}" %*\r\n`);
  }
  const run = (...args: string[]) =>
    runCli([...args, "--project-dir", dir], {
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
    });
  return { dir, run };
}

test("REQ-979 SCN-979a: a Maven run with no Cucumber in the project is no proof", () => {
  const { dir, run } = bddProject(
    'mvn test -Dcucumber.filter.tags="{tags}"',
    { mvn: 'echo "Tests run: 12, Failures: 0"' },
    { "pom.xml": "<project><artifactId>orders</artifactId></project>\n" }
  );
  within(dir, () => {
    const r = run("apply", "REQ-031");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /apply_no_scenario_ran/);
    assert.ok(!fs.existsSync(path.join(dir, ".specgate/evidence/REQ-031/evidence.json")));
    assert.equal(status(dir, "REQ-031"), "Approved");
  });
});

test("REQ-979 SCN-979b: the runner found no scenario", () => {
  const { dir, run } = bddProject(
    'cucumber-js --tags "{tags}"',
    { "cucumber-js": 'echo "0 scenarios"; echo "0 steps"' },
    { "features/step_definitions/s.js": "// steps\n" }
  );
  within(dir, () => {
    const r = run("apply", "REQ-031");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /apply_no_scenario_ran/);
  });
});

test("REQ-979: scenarios that ran prove the cases no test names", () => {
  const { dir, run } = bddProject(
    'cucumber-js --tags "{tags}"',
    { "cucumber-js": 'echo "1 scenario (1 passed)"' },
    { "features/step_definitions/s.js": "// steps\n" }
  );
  within(dir, () => {
    const r = run("apply", "REQ-031");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const kept = JSON.parse(read(dir, ".specgate/evidence/REQ-031/evidence.json"));
    assert.equal(kept.scenarios.ran, "ran");
  });
});

test("REQ-979: a command of the project's own that says nothing is not known to have run any", () => {
  const { dir, run } = bddProject("sh tools/own {tags}", { own: "true" });
  within(dir, () => {
    const r = run("apply", "REQ-031");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /apply_scenario_not_proved/);
    write(dir, "test/a.test.js", HEAD + passing("SCN-031a cancels"));
    const named = run("apply", "REQ-031");
    assert.equal(named.status, 0, named.stdout + named.stderr);
    const kept = JSON.parse(read(dir, ".specgate/evidence/REQ-031/evidence.json"));
    assert.equal(kept.scenarios.ran, "unknown");
  });
});

test("REQ-979 SCN-979c: a before in which nothing ran is not called red", () => {
  const { dir, run } = bddProject(
    'mvn -q test -Dcucumber.filter.tags="{tags}"',
    { mvn: 'echo "[ERROR] Plugin could not be resolved"; exit 1' },
    { "pom.xml": "<project><artifactId>cucumber-java</artifactId></project>\n" }
  );
  within(dir, () => {
    const r = run("evidence", "before", "REQ-031");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /red, as before the code/);
    assert.match(r.stdout, /no scenario ran/);
    const kept = JSON.parse(read(dir, ".specgate/evidence/REQ-031/before/run.json"));
    assert.equal(kept.ran, "none");
  });
});

test("REQ-979: what a run's command, project and output say of it", () => {
  const kind = (command: string, output: string, exitCode: number, runner = true) =>
    scenarioRunKind({ command, output, exitCode, runner });
  assert.equal(
    kind("npx bddgen && npx playwright test --grep @REQ-1", "  2 passed (3s)", 0),
    "ran"
  );
  assert.equal(kind("npx playwright test", "Error: No tests found", 1), "none");
  assert.equal(kind("npx playwright test", "  2 passed (3s)", 0, false), "none");
  assert.equal(kind("npx bddgen && npx playwright test", "Missing step definitions: 2", 1), "none");
  assert.equal(kind("npx playwright test", "  1 failed\n  1 passed (3s)", 1), "ran");
  assert.equal(kind("./mvnw -q test", "", 0), "ran");
  assert.equal(kind("./gradlew test", "Tests run: 0, Failures: 0", 0), "none");
  assert.equal(kind("mvn test", "Tests run: 3, Failures: 1", 1), "ran");
  assert.equal(kind("npm run test:bdd", "3 scenarios (3 passed)", 0), "ran");
  assert.equal(kind("npm run test:bdd", "10 scenarios (10 passed)", 0), "ran");
  assert.equal(kind("node scripts/own.mjs", "", 0), "unknown");
  assert.equal(kind("node scripts/own.mjs", "", 1), "unknown");
});

// ── REQ-980 and REQ-981 ──────────────────────────────────────────────────────

const DELTA =
  "# Delta — orders\n\n## ADDED Requirements\n\n### Requirement: REQ-031 — Cancel an order\n\n" +
  "The system SHALL cancel an order that has not been sent.\n\n" +
  "#### Scenario: SCN-031a — Not sent yet\n\n- GIVEN an order not sent\n- WHEN the customer cancels it\n- THEN it is cancelled\n\n" +
  "#### Scenario: Already sent\n\n- GIVEN an order already sent\n- WHEN the customer cancels it\n- THEN it is refused\n\n" +
  "<!-- specgate:trace actor=Customer kind=functional -->\n";

function change(): string {
  const dir = newProject("sg-honest-");
  git(dir, "init", "-q", "-b", "main");
  git(dir, "config", "user.email", "ana@example.com");
  git(dir, "config", "user.name", "Ana");
  assert.equal(sg(dir, "propose", "draft-orders", "--capability", "orders").status, 0);
  write(dir, "docs/specs/changes/draft-orders/specs/orders/spec.md", DELTA);
  write(
    dir,
    "docs/specs/changes/draft-orders/discover.md",
    "# Discover: draft-orders\n\n## Context\n\nCustomers call to cancel.\n\n## Use case\n\n1. A customer cancels.\n\n## Acceptance criteria\n\n- AC-1: An order not sent is cancelled.\n"
  );
  return dir;
}
const approve = (dir: string, tty: boolean) =>
  runCli(["change", "approve", "draft-orders", "--project-dir", dir], {
    env: { ...process.env, SPECGATE_ASSUME_TTY: tty ? "1" : "" },
  });

test("REQ-980 SCN-980a: approving gives each scenario without an id its own", () =>
  within(change(), (dir) => {
    const r = approve(dir, true);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /SCN-031b/);
    const delta = read(dir, "docs/specs/changes/draft-orders/specs/orders/spec.md");
    assert.match(delta, /#### Scenario: SCN-031a — Not sent yet/);
    assert.match(delta, /#### Scenario: SCN-031b — Already sent/);
    assert.match(read(dir, "features/orders/REQ-031.feature"), /@REQ-031 @SCN-031b/);
    // Sealed as written: nothing reads as changed after the approval.
    assert.doesNotMatch(sg(dir, "change", "validate", "draft-orders").stdout, /changed/);
  }));

test("REQ-981 SCN-981a: an agent that approves what a person approved is told it can go on", () =>
  within(change(), (dir) => {
    assert.equal(approve(dir, true).status, 0);
    const file = "docs/specs/changes/draft-orders/approvals.json";
    const before = read(dir, file);
    const r = approve(dir, false);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /already approved/);
    assert.match(r.stdout, /Ana/);
    assert.equal(read(dir, file), before);
  }));

test("REQ-981 SCN-981b: a delta edited after its approval needs the person again", () =>
  within(change(), (dir) => {
    assert.equal(approve(dir, true).status, 0);
    const delta = "docs/specs/changes/draft-orders/specs/orders/spec.md";
    write(dir, delta, read(dir, delta).replace("it is refused", "it is accepted"));
    const r = approve(dir, false);
    assert.equal(r.status, 1);
    assert.match(r.stdout + r.stderr, /approve_needs_person/);
  }));

// ── REQ-663 ──────────────────────────────────────────────────────────────────

test("REQ-663 SCN-663e: Playwright or Maven alone run no scenario, and none is required", () => {
  const dir = newProject("sg-honest-");
  within(dir, () => {
    const web = path.join(dir, "web");
    const java = path.join(dir, "java");
    write(dir, "web/package.json", '{"devDependencies":{"@playwright/test":"1"}}');
    write(dir, "java/pom.xml", "<project><artifactId>orders</artifactId></project>");
    assert.equal(bddCommandFor(web), null);
    assert.equal(bddCommandFor(java), null);
    write(dir, "java/core/pom.xml", "<artifactId>cucumber-java</artifactId>");
    assert.match(String(bddCommandFor(java)), /^mvn /);
    write(dir, "web/package.json", '{"devDependencies":{"playwright-bdd":"8"}}');
    assert.match(String(bddCommandFor(web)), /bddgen/);
    const out = path.join(dir, "new");
    write(dir, "new/package.json", '{"name":"n","devDependencies":{"@playwright/test":"1"}}');
    const r = runCli(["init", "--yes", "--no-git", "--no-agents", "--no-ci"], {
      cwd: out,
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(fs.readFileSync(path.join(out, ".specgate/gate.yaml"), "utf8"), /^bdd:/m);
    const config = path.join(out, "harness.config.yaml");
    if (fs.existsSync(config))
      assert.doesNotMatch(fs.readFileSync(config, "utf8"), /^bdd_cmd:\s*\S/m);
  });
});

/**
 * weak-proof REQ-1008 … REQ-1010: what the gate says of work that nothing
 * proves — old tests that check less, code that asks if it is being tested —
 * and what the strict checks look for in a Node project.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import {
  assertionCount,
  readsTestRunner,
  testCount,
} from "../../packages/core/src/domain/WeakProof";

const TEST = "test/a.test.js";
const HEAD = 'const test = require("node:test");\nconst assert = require("node:assert");\n';
const SENT =
  'test("REQ-031 SCN-031a cancels", () => {\n  assert.ok(true);\n  assert.equal(1, 1);\n});\n';
const SPARE = 'test("cancels twice", () => {\n  assert.equal(2, 2);\n});\n';
const LESS = "old_tests_check_less";
const KNOWS = "code_knows_its_tests";

let seed = "";
test.after(() => seed && removeProject(seed));

/** main with REQ-031 delivered and tested, and a branch from it. */
function project(): string {
  if (!seed) {
    seed = newProject("sg-weak-");
    fs.rmSync(path.join(seed, "features", "core"), { recursive: true });
    write(
      seed,
      "spec.md",
      "# Spec\n\n## REQ-031 — Cancel an order\n\nThe system SHALL let a customer cancel an order.\n\n" +
        `<!-- specgate:trace status=Implemented feature=features/orders/cancel.feature test=${TEST} code=src/cancel.js -->\n\n` +
        "## REQ-040 — Export orders\n\nThe system SHALL export the orders of a month.\n\n<!-- specgate:trace status=Draft -->\n"
    );
    write(
      seed,
      "features/orders/cancel.feature",
      "Feature: Cancel an order\n\n  @REQ-031 @SCN-031a\n  Scenario: Cancelling an order not sent yet\n    Given an order of two items paid by the customer\n    When the customer cancels the order\n    Then the customer reads that the order is cancelled\n"
    );
    write(seed, "src/cancel.js", "// REQ-031\nexports.cancel = () => true;\n");
    write(seed, TEST, HEAD + SENT + SPARE);
    write(seed, "test/draft.test.js", `${HEAD}test("REQ-040 later", () => assert.ok(true));\n`);
    write(
      seed,
      "package.json",
      '{ "name": "shop", "version": "1.0.0", "scripts": { "test": "node --test" } }\n'
    );
    write(seed, "harness.config.yaml", 'harness_version: 1\ntest_cmd: "npm test"\n');
    assert.equal(runCli(["matrix", "--project-dir", seed]).status, 0);
  }
  // In a folder of its own: removeProject removes the parent.
  const own = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sg-weak-")));
  const dir = path.join(own, "shop");
  fs.cpSync(seed, dir, { recursive: true });
  git(dir, "init", "-q", "-b", "main");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "main");
  git(dir, "checkout", "-qb", "work");
  return dir;
}

/** What `check --base main` says with these files on the branch; it always passes. */
function said(files: Record<string, string>, after?: (dir: string) => void): string[] {
  const dir = project();
  try {
    for (const [rel, text] of Object.entries(files)) write(dir, rel, text);
    after?.(dir);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "work");
    const r = runCli(["check", dir, "--base", "main", "--json"]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const stages = JSON.parse(r.stdout).stages as Array<{
      findings: Array<{ code: string; severity: string; message: string }>;
    }>;
    return stages
      .flatMap((s) => s.findings)
      .filter((f) => f.code === LESS || f.code === KNOWS)
      .map((f) => `${f.severity} ${f.code} ${f.message}`);
  } finally {
    removeProject(dir);
  }
}

test("REQ-1009 SCN-1009a: the assertions of a delivered requirement's test removed are said", () => {
  const found = said({ [TEST]: `${HEAD}test("REQ-031 SCN-031a cancels", () => {});\n${SPARE}` });
  assert.equal(found.length, 1);
  assert.match(found[0], /^warning old_tests_check_less /);
  assert.match(found[0], /test\/a\.test\.js/);
  assert.match(found[0], /REQ-031/);
  assert.match(found[0], /3 .*1/);
});

test("REQ-1009 SCN-1009a: a test file moved on the way is still compared", () => {
  const found = said({}, (dir) => {
    fs.mkdirSync(path.join(dir, "test", "orders"));
    fs.rmSync(path.join(dir, TEST));
    write(dir, "test/orders/a.test.js", HEAD + SENT.replace("  assert.equal(1, 1);\n", "") + SPARE);
    write(
      dir,
      "spec.md",
      fs.readFileSync(path.join(dir, "spec.md"), "utf8").replace(TEST, "test/orders/a.test.js")
    );
    assert.equal(runCli(["matrix", "--project-dir", dir]).status, 0);
  });
  assert.equal(found.length, 1);
  assert.match(found[0], /test\/orders\/a\.test\.js/);
});

test("REQ-1009 SCN-1009b: a test removed with its assertions is not said, nor one more test", () => {
  assert.deepEqual(said({ [TEST]: HEAD + SENT }), []);
  assert.deepEqual(
    said({ [TEST]: `${HEAD}${SENT}${SPARE}${SPARE.replace("twice", "again")}` }),
    []
  );
});

test("REQ-1009: the test of a requirement not delivered is not looked at", () => {
  assert.deepEqual(said({ "test/draft.test.js": `${HEAD}test("REQ-040 later", () => {});\n` }), []);
});

test("REQ-1010 SCN-1010a: code right only under the runner is said, with its line", () => {
  const found = said({
    "src/cancel.js": "// REQ-031\nexports.cancel = () => (process.env.VITEST ? true : false);\n",
  });
  assert.equal(found.length, 1);
  assert.match(found[0], /^warning code_knows_its_tests .*src\/cancel\.js:2/);
  assert.match(found[0], /VITEST/);
});

test("REQ-1010 SCN-1010b: the same in a test, or in a configuration file, is not said", () => {
  const line = 'if (process.env.VITEST) console.log("tested");\n';
  assert.deepEqual(
    said({
      [TEST]: HEAD + line + SENT + SPARE,
      "vite.config.js": line,
      "test/helpers/env.js": line,
    }),
    []
  );
});

test("REQ-1010: what was there before the branch is not said", () => {
  const dir = project();
  try {
    git(dir, "checkout", "-q", "main");
    write(
      dir,
      "src/cancel.js",
      "// REQ-031\nexports.cancel = () => !!process.env.VITEST || true;\n"
    );
    git(dir, "commit", "-qam", "before");
    git(dir, "checkout", "-q", "work");
    git(dir, "merge", "-q", "main");
    write(
      dir,
      "src/cancel.js",
      `// REQ-031\n\n${fs.readFileSync(path.join(dir, "src/cancel.js"), "utf8")}`
    );
    git(dir, "commit", "-qam", "moved a line down");
    const r = runCli(["check", dir, "--base", "main", "--json"]);
    assert.equal(r.status, 0, r.stdout);
    assert.doesNotMatch(r.stdout, /code_knows_its_tests/);
  } finally {
    removeProject(dir);
  }
});

test("REQ-1009: assertions moved into a helper of the tests are not said", () => {
  const helper =
    'const assert = require("node:assert");\nexports.expectSame = (a, b) => assert.equal(a, b);\n';
  assert.deepEqual(
    said({
      "test/support/same.js": helper,
      [TEST]:
        'import test from "node:test";\nimport { expectSame } from "./support/same.js";\n' +
        (SENT + SPARE).replace(/assert\.\w+\(/g, "expectSame("),
    }),
    []
  );
  assert.equal(assertionCount('import assert from "node:assert/strict";', "a.test.js"), 0);
});

test("REQ-1009: assertions are counted in the languages of the tests, not in comments or strings", () => {
  for (const [text, n, file] of [
    ["expect(a).toBe(1);\nexpect<number>(b).toBe(2);", 2, "a.test.ts"],
    ["// expect(a).toBe(1);\n/* assert(x); */\nconst s = 'expect(1)';", 0, "a.test.ts"],
    [
      "Assertions.assertEquals(1, x);\nassertThat(y).isTrue();\nverify(mock).call();",
      3,
      "ATest.java",
    ],
    [
      "import { expect } from 'vitest';\nimport static org.junit.Assertions.assertEquals;",
      0,
      "a.test.ts",
    ],
    ["    assert total == 3\n    # assert total == 4\n    self.assertEqual(1, x)", 2, "test_a.py"],
    ["Assert.Equal(1, x);\nAssert.True(y);", 2, "ATests.cs"],
  ] as Array<[string, number, string]>)
    assert.equal(assertionCount(text, file), n, text);
  assert.equal(testCount('test("a", f);\nit.each([1])("b", f);\nlatest(1);', "a.test.ts"), 2);
  assert.equal(testCount("@Test\nvoid a() {}\n@ParameterizedTest\nvoid b() {}", "ATest.java"), 2);
  assert.equal(testCount("def test_a():\n    pass\ndef helper():\n    pass", "test_a.py"), 1);
});

test("REQ-1010: reading the runner's variable is told from setting it or naming it", () => {
  for (const line of [
    "return process.env.VITEST ? 10 : 3;",
    'if (process.env["JEST_WORKER_ID"] !== undefined) return 1;',
    "const { NODE_TEST_CONTEXT } = process.env;",
    'if os.environ.get("PYTEST_CURRENT_TEST"):',
  ])
    assert.ok(readsTestRunner(line), line);
  for (const line of [
    "delete env.NODE_TEST_CONTEXT;",
    "  env: { ...process.env, NODE_TEST_CONTEXT: undefined },",
    "process.env.VITEST = '';",
    "// not when process.env.VITEST is set",
    "const VITESTS = 1;",
    '  "JEST_WORKER_ID",',
  ])
    assert.equal(readsTestRunner(line), null, line);
});

test("REQ-1009: a large file with no end in sight is read in one pass", () => {
  const started = Date.now();
  for (const text of [
    "`".repeat(200_001),
    "/*".repeat(200_000),
    "expect<".repeat(100_000),
    " ".repeat(500_000),
  ]) {
    assertionCount(text, "a.test.ts");
    testCount(text, "a.test.ts");
    readsTestRunner(text);
  }
  assert.ok(Date.now() - started < 3000, `${Date.now() - started} ms`);
});

/** The run of the semgrep check in a harness.config.yaml. */
const semgrepOf = (dir: string) =>
  /name: semgrep\n\s+run: "([^"]*)"/.exec(
    fs.readFileSync(path.join(dir, "harness.config.yaml"), "utf8")
  )?.[1] ?? "";

test("REQ-1008 SCN-1008a: a Node project's strict checks look for eval and for shell commands", () => {
  const dir = project();
  try {
    const r = runCli(["quality", "init", "--level", "strict", "--project-dir", dir]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const run = semgrepOf(dir);
    for (const rules of ["p/typescript", "p/react", "eval-detected", "detect-child-process"])
      assert.ok(run.includes(rules), `${rules}: ${run}`);
  } finally {
    removeProject(dir);
  }
});

test("REQ-1008 SCN-1008b: a project already set up keeps its own command", () => {
  const ran = "semgrep-stand-in.txt";
  const dir = project();
  try {
    write(
      dir,
      "harness.config.yaml",
      `harness_version: 1\ntest_cmd: "npm test"\nchecks:\n  - name: semgrep\n    run: "echo as-written > ${ran}"\n    when: end\n`
    );
    write(dir, ".gitignore", `${ran}\n`);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "checks");
    const r = runCli(["check", dir, "--base", "main", "--json"]);
    assert.match(fs.readFileSync(path.join(dir, ran), "utf8"), /as-written/, r.stdout);
    assert.match(semgrepOf(dir), /^echo as-written/);
  } finally {
    removeProject(dir);
  }
});

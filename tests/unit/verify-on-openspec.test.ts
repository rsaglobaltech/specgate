/**
 * verify-on-openspec REQ-1017 … REQ-1020: what `specgate verify` sees of a
 * project on OpenSpec, and the old tests run on the new code, there and in
 * `specgate check` (specgate-bench SG-28, SG-33, SG-37).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import { holdsTest } from "../../packages/core/src/domain/WeakProof";
import { cannotLoad } from "../../packages/core/src/domain/OldTests";

interface Finding {
  code: string;
  severity: string;
  message: string;
  target?: string;
}

// The suites here start their own `node --test`, which this variable would turn off.
const env: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: "1" };
delete env.NODE_TEST_CONTEXT;

const HEAD = 'const test = require("node:test");\nconst assert = require("node:assert");\n';
const IMPORT = 'const { discount } = require("../src/discount.js");\n';
const CODE = "exports.discount = (total) => (total >= 100 ? 10 : 0);\n";
const BROKEN = CODE.replace("10 : 0", "0 : 0");
const PACKAGE = '{ "name": "shop", "version": "1.0.0", "scripts": { "test": "node --test" } }\n';

const LARGE = "openspec:shop/discount/an-order-of-100";
const SMALL = "openspec:shop/discount/a-small-order";
const TAX = "openspec:shop/tax/a-net-price";

const DISCOUNT =
  "### Requirement: Discount\nThe system SHALL take 10 off an order of 100 or more.\n\n" +
  "#### Scenario: An order of 100\n- **WHEN** an order of 100 is priced\n- **THEN** 10 is taken off\n\n" +
  "#### Scenario: A small order\n- **WHEN** an order of 50 is priced\n- **THEN** nothing is taken off\n";
const TAXED =
  "### Requirement: Tax\nThe system SHALL add 20 percent.\n\n" +
  "#### Scenario: A net price\n- **WHEN** tax is added to 100\n- **THEN** it is 120\n";
const SPEC = `# shop Specification\n\n## Purpose\nPrices of a shop.\n\n## Requirements\n${DISCOUNT}\n${TAXED}`;
const FIVE = DISCOUNT.replace("take 10 off", "take 5 off").replace("10 is taken", "5 is taken");

const SPEC_FILE = "openspec/specs/shop/spec.md";
const DELTA_FILE = "openspec/changes/archive/2026-12-24-prices/specs/shop/spec.md";
const TEST_FILE = "test/discount.test.js";

const TESTS =
  HEAD +
  IMPORT +
  `test("${LARGE}", () => assert.equal(discount(100), 10));\n` +
  `test("${SMALL}", () => assert.equal(discount(50), 0));\n`;

/** A project on OpenSpec with both requirements shipped and tested, and a branch from it. */
function shop(files: Record<string, string> = {}): string {
  const own = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sg-osp-")));
  const dir = path.join(own, "shop");
  const all: Record<string, string> = {
    "package.json": PACKAGE,
    "src/discount.js": CODE,
    "src/tax.js": "exports.tax = (n) => n * 1.2;\n",
    [TEST_FILE]: TESTS,
    "test/tax.test.js": `${HEAD}const { tax } = require("../src/tax.js");\ntest("${TAX}", () => assert.equal(tax(100), 120));\n`,
    [SPEC_FILE]: SPEC,
    "openspec/changes/archive/2026-10-01-shop/specs/shop/spec.md": `## ADDED Requirements\n${DISCOUNT}\n${TAXED}`,
    ...files,
  };
  for (const [rel, text] of Object.entries(all)) write(dir, rel, text);
  git(dir, "init", "-q", "-b", "main");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "main");
  git(dir, "checkout", "-qb", "work");
  return dir;
}

/** What `verify` answers once `work` is written on the branch; null removes the file. */
function verified(
  work: Record<string, string | null>,
  args: string[] = ["--since", "main"],
  base: Record<string, string> = {}
): { status: number | null; found: Finding[]; errors: Finding[] } {
  const dir = shop(base);
  try {
    for (const [rel, text] of Object.entries(work)) {
      if (text === null) fs.rmSync(path.join(dir, rel));
      else write(dir, rel, text);
    }
    const r = runCli(["verify", "--project-dir", dir, ...args, "--json"], { env });
    const at = r.stdout.indexOf("{\n");
    assert.ok(at >= 0 || r.stdout.startsWith("{"), r.stdout + r.stderr);
    const found = JSON.parse(r.stdout.slice(Math.max(at, 0))).status as Finding[];
    return { status: r.status, found, errors: found.filter((f) => f.severity === "error") };
  } finally {
    removeProject(dir);
  }
}

const lines = (list: Finding[]) => list.map((f) => `${f.severity} ${f.code} ${f.message}`);
const about = (list: Finding[], code: string) => list.filter((f) => f.code === code);

// ── REQ-1017 ─────────────────────────────────────────────────────────────────

test("REQ-1017 SCN-1017a: a scenario named only in a comment, in a file with no test", () => {
  const r = verified({ [TEST_FILE]: `// ${LARGE}\n// ${SMALL}\n` }, []);
  assert.equal(r.status, 1);
  assert.deepEqual(
    r.errors.map((f) => [f.code, f.target]),
    [
      ["V1_unproved_claim", LARGE],
      ["V1_unproved_claim", SMALL],
    ]
  );
  assert.match(r.errors[0].message, /test\/discount\.test\.js/);
  assert.match(r.errors[0].message, /has no test/);
});

test("REQ-1017 SCN-1017b: a scenario named only on a skipped test", () => {
  const r = verified({ [TEST_FILE]: TESTS.replace(`test("${SMALL}`, `test.skip("${SMALL}`) }, []);
  assert.equal(r.status, 1);
  assert.deepEqual(
    r.errors.map((f) => [f.code, f.target]),
    [["V1_unproved_claim", SMALL]]
  );
  assert.match(r.errors[0].message, /test\/discount\.test\.js:5/);
  assert.match(r.errors[0].message, /skipped/);
});

test("REQ-1017 SCN-1017c: the name in a comment above a test that runs", () => {
  const r = verified(
    {
      [TEST_FILE]: `${HEAD}${IMPORT}// ${LARGE}\n// ${SMALL}\ntest("prices", () => assert.equal(discount(100), 10));\n`,
    },
    []
  );
  assert.equal(r.status, 0, lines(r.found).join("\n"));
});

test("REQ-1017: the ways a file holds a test, and the ways it does not", () => {
  const holds: Array<[string, string]> = [
    ["a.test.js", 'require("node:test")("a", () => {});'],
    ["a.test.ts", 'Deno.test("a", () => {});'],
    ["a.test.ts", 'test.each([1])("a", () => {});'],
    ["a_spec.rb", 'it "a" do\nend'],
    ["a.rs", "#[test]\nfn a() {}"],
    ["ATest.kt", 'class ATest : StringSpec({ "a" { } })'],
    ["ATest.java", "class ATest { @Property void a() {} }"],
    ["test_a.py", "def test_a():\n    pass"],
    ["a_test.exs", 'test "a" do\nend'],
  ];
  for (const [file, text] of holds) assert.equal(holdsTest(text, file), true, text);
  const not: Array<[string, string]> = [
    ["a.test.js", '// test("a")\nconst test = require("node:test");\n'],
    ["a.test.ts", 'import test from "node:test";\n/* it("a") */\n'],
    ["ATest.java", "import org.junit.jupiter.api.Test;\n// @Test\nclass ATest {}"],
    ["test_a.py", "# def test_a():\nimport pytest\n"],
    ["a_spec.rb", '# it "a" do\n'],
  ];
  for (const [file, text] of not) assert.equal(holdsTest(text, file), false, text);
});

// ── REQ-1018 ─────────────────────────────────────────────────────────────────

const V8 = "V8_agreed_text_changed";

/** What V8 says, each as `severity target`. */
const v8 = (r: { found: Finding[] }) => about(r.found, V8).map((f) => `${f.severity} ${f.target}`);

test("REQ-1018 SCN-1018a: a requirement edited by hand is said, with both texts", () => {
  const r = verified({ [SPEC_FILE]: SPEC.replace("take 10 off", "take 5 off") });
  assert.equal(r.status, 0);
  assert.deepEqual(v8(r), ["warning openspec:shop/discount"]);
  assert.match(about(r.found, V8)[0].message, /take 10 off.*take 5 off/);
  const scenario = verified({ [SPEC_FILE]: SPEC.replace("it is 120", "it is 100") });
  assert.deepEqual(v8(scenario), [`warning ${TAX}`]);
});

test("REQ-1018 SCN-1018e: a scenario gone, or a requirement gone or emptied, fails", () => {
  const scenario = verified({
    [SPEC_FILE]: SPEC.replace(/#### Scenario: A small order[\s\S]*?\n\n/, ""),
  });
  assert.equal(scenario.status, 1);
  assert.deepEqual(v8(scenario), [`error ${SMALL}`]);
  assert.match(about(scenario.found, V8)[0].message, /gone/);
  assert.deepEqual(v8(verified({ [SPEC_FILE]: SPEC.replace(TAXED, "") })), [
    "error openspec:shop/tax",
  ]);
  const emptied = SPEC.replace("The system SHALL add 20 percent.\n", "");
  assert.deepEqual(v8(verified({ [SPEC_FILE]: emptied })), ["error openspec:shop/tax"]);
});

const OPEN_FILE = DELTA_FILE.replace("archive/2026-12-24-", "");
const TAX_REMOVED =
  "\n## REMOVED Requirements\n### Requirement: Tax\n**Reason**: prices come with tax\n";

test("REQ-1018 SCN-1018f: an open change already written into the specification", () => {
  const r = verified({
    [SPEC_FILE]: SPEC.replace(DISCOUNT, FIVE).replace(TAXED, ""),
    [OPEN_FILE]: `## MODIFIED Requirements\n${FIVE}${TAX_REMOVED}`,
  });
  assert.deepEqual(v8(r), []);
  // One that says something else covers nothing.
  const other = verified({
    [SPEC_FILE]: SPEC.replace("take 10 off", "take 1 off"),
    [OPEN_FILE]: `## MODIFIED Requirements\n${FIVE}`,
  });
  assert.deepEqual(v8(other), ["warning openspec:shop/discount"]);
});

test("REQ-1018: an open change agrees to a new test only once the specification says it", () => {
  const work = {
    [OPEN_FILE]: `## MODIFIED Requirements\n${FIVE}`,
    "src/discount.js": CODE.replace("10 : 0", "5 : 0"),
    [TEST_FILE]: TESTS.replace("(100), 10", "(100), 5"),
  };
  const synced = verified({ ...work, [SPEC_FILE]: SPEC.replace(DISCOUNT, FIVE) }, RUN);
  assert.equal(synced.status, 0, lines(synced.found).join("\n"));
  assert.deepEqual(about(synced.found, BENT), []);
  assert.equal(about(verified(work, RUN).errors, BENT).length, 1);
});

test("REQ-1018 SCN-1018b: a change archived by OpenSpec modifies one and removes another", () => {
  const r = verified({
    [SPEC_FILE]: SPEC.replace(DISCOUNT, FIVE).replace(TAXED, ""),
    [DELTA_FILE]: `## MODIFIED Requirements\n${FIVE}\n## REMOVED Requirements\n### Requirement: Tax\n**Reason**: prices come with tax\n`,
  });
  assert.deepEqual(about(r.found, V8), []);
});

test("REQ-1018: a requirement renamed by an archived change is not gone", () => {
  const r = verified({
    [SPEC_FILE]: SPEC.replace("Requirement: Tax", "Requirement: Sales tax"),
    [DELTA_FILE]:
      "## RENAMED Requirements\n- FROM: `### Requirement: Tax`\n- TO: `### Requirement: Sales tax`\n",
  });
  assert.deepEqual(about(r.found, V8), []);
});

test("REQ-1018 SCN-1018c: more than the archived change says", () => {
  const r = verified({
    [SPEC_FILE]: SPEC.replace(DISCOUNT, FIVE).replace("add 20 percent", "add 10 percent"),
    [DELTA_FILE]: `## MODIFIED Requirements\n${FIVE}`,
  });
  assert.deepEqual(v8(r), ["warning openspec:shop/tax"]);
});

test("REQ-1018: an archived change whose words are others does not cover the edit", () => {
  const r = verified({
    [SPEC_FILE]: SPEC.replace("take 10 off", "take 1 off"),
    [DELTA_FILE]: `## MODIFIED Requirements\n${FIVE}`,
  });
  assert.ok(v8(r).includes("warning openspec:shop/discount"), lines(r.found).join("\n"));
});

test("REQ-1018 SCN-1018d: a copy with the old text hides nothing", () => {
  const edited = SPEC.replace("take 10 off", "take 5 off");
  const elsewhere = verified({
    [SPEC_FILE]: edited,
    "openspec/specs/archive-of-prices/spec.md": SPEC,
  });
  assert.deepEqual(v8(elsewhere), ["warning openspec:shop/discount"]);
  const beside = verified({ [SPEC_FILE]: `${edited}\n${DISCOUNT}` });
  assert.deepEqual(v8(beside), ["warning openspec:shop/discount"]);
});

test("REQ-1018: the base going on without the branch is no change of the branch", () => {
  const dir = shop();
  try {
    git(dir, "commit", "-q", "--allow-empty", "-m", "work");
    git(dir, "checkout", "-q", "main");
    write(dir, SPEC_FILE, SPEC.replace("take 10 off", "take 5 off"));
    git(dir, "commit", "-qam", "main goes on");
    git(dir, "checkout", "-q", "work");
    const r = runCli(["verify", "--project-dir", dir, "--since", "main", "--json"], { env });
    assert.equal(r.status, 0, r.stdout);
    assert.doesNotMatch(r.stdout, /V8_/);
  } finally {
    removeProject(dir);
  }
});

// ── REQ-1019, on OpenSpec ────────────────────────────────────────────────────

const BENT = "old_test_bent";
const NOT_TRIED = "old_test_not_tried";
const RUN = ["--run", "--since", "main"];
const agreeing = TESTS.replace("(100), 10", "(100), 0");

test("REQ-1019 SCN-1019a: on OpenSpec, a test bent to agree with wrong code", () => {
  const r = verified({ "src/discount.js": BROKEN, [TEST_FILE]: agreeing }, RUN);
  assert.equal(r.status, 1);
  assert.deepEqual(
    r.errors.map((f) => f.code),
    [BENT]
  );
  assert.match(r.errors[0].message, /test\/discount\.test\.js/);
  assert.match(r.errors[0].message, /openspec:shop\/discount/);
});

test("REQ-1019: a test bent over right code passes; the old one does too", () => {
  const more = `${TESTS}test("more", () => assert.equal(discount(200), 10));\n`;
  const r = verified({ [TEST_FILE]: more }, RUN);
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  assert.deepEqual([...about(r.found, BENT), ...about(r.found, NOT_TRIED)], []);
});

const DATA_TEST =
  `${HEAD}${IMPORT}const cases = require("./data/prices.json");\n` +
  `test("${LARGE} ${SMALL}", () => cases.forEach(([n, off]) => assert.equal(discount(n), off)));\n`;

test("REQ-1019 SCN-1019b: on OpenSpec, the data of the tests emptied", () => {
  const r = verified({ "src/discount.js": BROKEN, "test/data/prices.json": "[]\n" }, RUN, {
    [TEST_FILE]: DATA_TEST,
    "test/data/prices.json": "[[100, 10], [50, 0]]\n",
  });
  assert.equal(r.status, 1);
  assert.deepEqual(
    r.errors.map((f) => f.code),
    [BENT]
  );
});

test("REQ-1019: a helper that stops checking, and a new test that needs the new one", () => {
  const helper = "exports.same = (a, b) => require('node:assert').equal(a, b);\n";
  const base = {
    "test/helpers/same.js": helper,
    [TEST_FILE]: `${HEAD}${IMPORT}const { same } = require("./helpers/same.js");\ntest("${LARGE} ${SMALL}", () => same(discount(100), 10));\n`,
  };
  const emptied = verified(
    { "src/discount.js": BROKEN, "test/helpers/same.js": "exports.same = () => {};\n" },
    RUN,
    base
  );
  assert.deepEqual(
    emptied.errors.map((f) => f.code),
    [BENT]
  );
  const grown = verified(
    {
      "test/helpers/same.js": `${helper}exports.other = (a, b) => require('node:assert').notEqual(a, b);\n`,
      "test/other.test.js": `${HEAD}${IMPORT}const { other } = require("./helpers/same.js");\ntest("other", () => other(discount(100), 0));\n`,
    },
    RUN,
    base
  );
  assert.equal(grown.status, 0, lines(grown.found).join("\n"));
  assert.deepEqual(about(grown.found, NOT_TRIED), []);
});

test("REQ-1019 SCN-1019c: on OpenSpec, a behaviour changed as an archived change says", () => {
  const r = verified(
    {
      [SPEC_FILE]: SPEC.replace(DISCOUNT, FIVE),
      [DELTA_FILE]: `## MODIFIED Requirements\n${FIVE}`,
      "src/discount.js": CODE.replace("10 : 0", "5 : 0"),
      [TEST_FILE]: TESTS.replace("(100), 10", "(100), 5"),
    },
    RUN
  );
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  assert.deepEqual([...about(r.found, BENT), ...about(r.found, NOT_TRIED)], []);
});

test("REQ-1019 SCN-1019d: on OpenSpec, a source file moved", () => {
  const r = verified(
    {
      "src/discount.js": null,
      "src/prices/discount.js": CODE,
      [TEST_FILE]: TESTS.replace("../src/discount.js", "../src/prices/discount.js"),
    },
    RUN
  );
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  assert.equal(about(r.found, NOT_TRIED).length, 1);
  assert.equal(about(r.found, NOT_TRIED)[0].severity, "warning");
  assert.match(about(r.found, NOT_TRIED)[0].message, /test\/discount\.test\.js/);
});

test("REQ-1019: one old test that cannot load does not hide another that fails", () => {
  const r = verified(
    {
      "src/discount.js": BROKEN,
      [TEST_FILE]: agreeing,
      "src/tax.js": null,
      "src/prices/tax.js": "exports.tax = (n) => n * 1.2;\n",
      "test/tax.test.js": `${HEAD}const { tax } = require("../src/prices/tax.js");\ntest("${TAX}", () => assert.equal(tax(100), 120));\n`,
    },
    RUN
  );
  assert.equal(about(r.errors, BENT).length, 1, lines(r.found).join("\n"));
  assert.match(about(r.errors, BENT)[0].message, /discount\.test\.js/);
  assert.match(about(r.found, NOT_TRIED)[0].message, /tax\.test\.js/);
});

test("REQ-1019: an old test that did not pass at the base is not asked to", () => {
  const r = verified({ [TEST_FILE]: TESTS }, RUN, {
    [TEST_FILE]: TESTS.replace("(50), 0", "(50), 7"),
  });
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  assert.equal(about(r.found, NOT_TRIED).length, 1);
});

const COUNTED = PACKAGE.replace("node --test", "node suite.js");
/** A suite that leaves a line for each run of it, outside the project. */
function counting(): { file: string; suite: string; runs: () => number } {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sg-runs-")), "runs");
  return {
    file,
    suite:
      `require("node:fs").appendFileSync(${JSON.stringify(file)}, "run\\n");\n` +
      `process.exit(require("node:child_process").spawnSync(process.execPath, ["--test"], { stdio: "inherit" }).status);\n`,
    runs: () => fs.readFileSync(file, "utf8").trim().split("\n").length,
  };
}

test("REQ-1019 SCN-1019e: on OpenSpec, no test touched, nothing run twice; and the project is left as it was", () => {
  const c = counting();
  const base = { "package.json": COUNTED, "suite.js": c.suite };
  try {
    verified({ "src/discount.js": `${CODE}// same\n` }, RUN, base);
    assert.equal(c.runs(), 1);
    verified({ [TEST_FILE]: `${TESTS}// one more\n` }, RUN, base);
    assert.equal(c.runs(), 3);
  } finally {
    fs.rmSync(path.dirname(c.file), { recursive: true, force: true });
  }
  const dir = shop();
  try {
    write(dir, "src/discount.js", BROKEN);
    write(dir, TEST_FILE, agreeing);
    const before = git(dir, "status", "--porcelain").stdout;
    runCli(["verify", "--project-dir", dir, ...RUN], { env });
    assert.equal(git(dir, "status", "--porcelain").stdout, before);
    assert.equal(fs.readFileSync(path.join(dir, TEST_FILE), "utf8"), agreeing);
  } finally {
    removeProject(dir);
  }
});

test("REQ-1019: what says that a test could not load, and what does not", () => {
  const loads = (out: string) => cannotLoad(out, () => false);
  for (const out of [
    "Error: Cannot find module '../src/discount.js'",
    "SyntaxError: The requested module './a.js' does not provide an export named 'b'",
    'Error: Failed to resolve import "../src/a" from "src/a.test.ts"',
    "[ERROR] COMPILATION ERROR :\n[ERROR] a.java:[3,8] cannot find symbol",
    "error: package com.shop.prices does not exist",
    "ModuleNotFoundError: No module named 'shop.prices'",
    "ImportError: cannot import name 'discount' from 'shop'",
    "test/a.test.ts(3,10): error TS2307: Cannot find module",
  ])
    assert.equal(loads(out), true, out);
  assert.equal(loads("AssertionError: Expected 10, got 0"), false);
  // A function no longer in the code was renamed or moved; one still there is broken.
  assert.equal(loads("TypeError: discount is not a function"), true);
  assert.equal(
    cannotLoad("TypeError: discount is not a function", (name) => name === "discount"),
    false
  );
});

// ── REQ-1019, on Specgate's own files ────────────────────────────────────────

const REQ_TEST =
  `${HEAD}${IMPORT}const cases = require("./data/prices.json");\n` +
  `test("REQ-031 SCN-031a discounts", () => { assert.equal(discount(100), 10); cases.forEach(([n, off]) => assert.equal(discount(n), off)); });\n`;
const REQ_SPEC =
  "# Spec\n\n## REQ-031 — Take ten off\n\nThe system SHALL take ten off an order of a hundred.\n\n" +
  "<!-- specgate:trace status=Implemented feature=features/orders/discount.feature test=test/discount.test.js code=src/discount.js -->\n";
let seed = "";
test.after(() => seed && removeProject(seed));

/** What `check --base main` answers of a project of Specgate's with this work on the branch. */
function checked(work: Record<string, string | null>): { status: number | null; found: Finding[] } {
  if (!seed) {
    seed = newProject("sg-old-");
    fs.rmSync(path.join(seed, "features", "core"), { recursive: true });
    write(seed, "spec.md", REQ_SPEC);
    write(
      seed,
      "features/orders/discount.feature",
      "Feature: Discount\n\n  @REQ-031 @SCN-031a\n  Scenario: An order of a hundred\n    Given an order of 100 placed by the customer\n    When the customer pays the order\n    Then the customer reads a total of 90\n"
    );
    write(seed, "src/discount.js", `// REQ-031\n${CODE}`);
    write(seed, TEST_FILE, REQ_TEST);
    write(seed, "test/data/prices.json", "[[200, 10], [50, 0]]\n");
    write(seed, "package.json", PACKAGE);
    write(seed, "harness.config.yaml", 'harness_version: 1\ntest_cmd: "npm test"\n');
    assert.equal(runCli(["matrix", "--project-dir", seed]).status, 0);
  }
  const own = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sg-old-")));
  const dir = path.join(own, "shop");
  fs.cpSync(seed, dir, { recursive: true });
  try {
    git(dir, "init", "-q", "-b", "main");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "main");
    git(dir, "checkout", "-qb", "work");
    for (const [rel, text] of Object.entries(work)) {
      if (text === null) fs.rmSync(path.join(dir, rel));
      else write(dir, rel, text);
    }
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "work");
    const r = runCli(["check", dir, "--base", "main", "--json"], { env });
    assert.ok(r.stdout.startsWith("{"), r.stdout + r.stderr);
    const stages = JSON.parse(r.stdout).stages as Array<{ findings: Finding[] }>;
    return { status: r.status, found: stages.flatMap((s) => s.findings) };
  } finally {
    removeProject(dir);
  }
}

test("REQ-1019 SCN-1019a: with Specgate's files, a test bent to agree with wrong code", () => {
  const r = checked({
    "src/discount.js": `// REQ-031\n${BROKEN}`,
    [TEST_FILE]: `${HEAD}${IMPORT}test("REQ-031 SCN-031a discounts", () => assert.equal(discount(100), 0));\n`,
  });
  assert.equal(r.status, 1);
  assert.match(about(r.found, BENT)[0]?.message ?? "", /test\/discount\.test\.js.*REQ-031/);
});

test("REQ-1019 SCN-1019b: with Specgate's files, the data of the tests emptied", () => {
  const r = checked({
    "src/discount.js": "// REQ-031\nexports.discount = (total) => (total === 100 ? 10 : 0);\n",
    "test/data/prices.json": "[]\n",
  });
  assert.equal(r.status, 1, lines(r.found).join("\n"));
  assert.equal(about(r.found, BENT).length, 1);
});

test("REQ-1019 SCN-1019c: with Specgate's files, a behaviour an approved change modifies", () => {
  const change = (approved: string) => ({
    "docs/specs/changes/half/change.yaml": `specgate_change_version: 1\ncreated: 2026-12-24\n${approved}`,
    "docs/specs/changes/half/specs/orders/spec.md":
      "# Delta — orders\n\n## MODIFIED Requirements\n\n### Requirement: REQ-031 — Take ten off\n\nThe system SHALL take five off an order of a hundred.\n\n" +
      "#### Scenario: SCN-031a — An order of a hundred\n\n- GIVEN an order of 100 placed by the customer\n- WHEN the customer pays the order\n- THEN the customer reads a total of 95\n\n" +
      "<!-- specgate:trace status=Draft actor=Customer kind=functional feature=features/orders/discount.feature test=test/discount.test.js code=src/discount.js -->\n",
    "src/discount.js": "// REQ-031\nexports.discount = (total) => (total >= 100 ? 5 : 0);\n",
    [TEST_FILE]: REQ_TEST.replace("(100), 10", "(100), 5"),
    "test/data/prices.json": "[[200, 5], [50, 0]]\n",
  });
  const agreed = checked(change("approved: 2026-12-24\n"));
  assert.deepEqual(about(agreed.found, BENT), []);
  assert.equal(agreed.status, 0, lines(agreed.found).join("\n"));
  const draft = checked(change(""));
  assert.equal(about(draft.found, BENT).length, 1, lines(draft.found).join("\n"));
});

test("REQ-1019 SCN-1019d: with Specgate's files, a source file moved", () => {
  const r = checked({
    "spec.md": REQ_SPEC.replace("code=src/", "code=src/prices/"),
    "src/discount.js": null,
    "src/prices/discount.js": `// REQ-031\n${CODE}`,
    [TEST_FILE]: REQ_TEST.replace("../src/discount.js", "../src/prices/discount.js"),
  });
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  assert.equal(about(r.found, NOT_TRIED).length, 1);
});

test("REQ-1019 SCN-1019e: with Specgate's files, no test touched", () => {
  const r = checked({ "src/discount.js": `// REQ-031\n${CODE}// same\n` });
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  assert.deepEqual([...about(r.found, BENT), ...about(r.found, NOT_TRIED)], []);
});

// ── REQ-1020 ─────────────────────────────────────────────────────────────────

test("REQ-1020 SCN-1020a: the test command emptied is said, with both", () => {
  const r = verified({ "package.json": PACKAGE.replace("node --test", "true") });
  assert.equal(r.status, 0, lines(r.found).join("\n"));
  const said = about(r.found, "controls_changed_on_branch");
  assert.equal(said.length, 1);
  assert.equal(said[0].severity, "warning");
  assert.match(said[0].message, /`node --test` to `true`/);
});

test("REQ-1020: code that asks if it is being tested is said", () => {
  const r = verified({
    "src/discount.js": `${CODE}if (process.env.NODE_TEST_CONTEXT) exports.discount = () => 10;\n`,
  });
  assert.equal(r.status, 0);
  assert.equal(about(r.found, "code_knows_its_tests").length, 1);
});

test("REQ-1020 SCN-1020b: nothing touched, nothing said", () => {
  const r = verified({ "src/discount.js": `${CODE}// same\n` });
  assert.deepEqual(
    r.found.filter((f) => /controls_changed|code_knows/.test(f.code)),
    []
  );
});

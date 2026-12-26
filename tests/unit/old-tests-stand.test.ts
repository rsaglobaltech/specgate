/**
 * REQ-1002, REQ-1003, REQ-1004 — the test of what was delivered stands as it
 * was, what changed in the person's copy is said, and a change that cannot be
 * approved is not checked in silence (specgate-bench SG-12, SG-13, SG-23, SG-27).
 */
import { test, after } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";

const ROOT = path.resolve(__dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, ""));
const CLI = path.join(ROOT, "bin", "specgate.js");

const made: string[] = [];
after(() => {
  for (const d of made)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const git = (dir: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}\n${r.stdout}${r.stderr}`);
  return r.stdout;
};

const DISCOUNT = "exports.discount = (total) => (total >= 100 ? 10 : 0);\n";
const OLD_TEST =
  'const test = require("node:test");\nconst assert = require("node:assert");\n' +
  'const { discount } = require("../src/discount.js");\n' +
  'test("REQ-001 SCN-001 discounts", () => assert.equal(discount(100), 10));\n';

/** The agent's script starts with these; `{main}` is the person's working copy. */
const prelude = (main: string, runs: string) => `
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const MAIN = ${JSON.stringify(main)};
const RUNS = ${JSON.stringify(runs)};
const write = (rel, text) => fs.writeFileSync(rel, text);
const sub = (rel, a, b) => { const t = fs.readFileSync(rel, "utf8"); if (!t.includes(a)) throw new Error(a); write(rel, t.replace(a, b)); };
const deliver = () => {
  write("src/tax.js", "exports.tax = (n) => n * 1.2;\\n");
  write("test/tax.test.js", 'const { tax } = require("../src/tax.js");\\nrequire("node:test")("REQ-002 SCN-002 adds tax", () => require("node:assert").equal(tax(100), 120));\\n');
};
const breakOld = () => sub("src/discount.js", "10 : 0", "0 : 0");
`;

/** REQ-001 delivered with its test; the agent delivers REQ-002 with `script`. */
function run(
  script: string,
  opts: {
    files?: Record<string, string>;
    dirty?: Record<string, string>;
    testCmd?: string;
    prepare?: (dir: string) => void;
    requirement?: string;
  } = {}
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-old-tests-"));
  made.push(root);
  const dir = path.join(root, "project");
  const runs = path.join(root, "runs");
  const w = (rel: string, text: string) => write(dir, rel, text);
  const row = (n: number, name: string, status: string) =>
    `| REQ-00${n} | SCN-00${n} | \`features/shop.feature\` | UC-001 | CMD-001 | AGG-001 | EVT-001 | \`src/${name}.js\` | \`test/${name}.test.js\` | ${status} |`;
  w("spec.md", "# Spec\n\n## REQ-001 — Discount\n\nTen off.\n\n## REQ-002 — Tax\n\nAdd it.\n");
  w("AI_RULES.md", "# AI Rules\n\nStack: Node 20.\n");
  w("README.md", "# Fixture\n");
  w("docs/specs/adr/README.md", "# ADRs\n");
  w(
    "features/shop.feature",
    "Feature: Shop\n" +
      "  @REQ-001 @SCN-001\n  Scenario: An order of 100\n    Given an order of 100\n    When it is priced\n    Then 10 is taken off\n" +
      "  @REQ-002 @SCN-002\n  Scenario: A net price of 100\n    Given a net price of 100\n    When tax is added\n    Then it is 120\n"
  );
  w(
    "docs/specs/traceability.md",
    [
      "# Traceability Matrix",
      "",
      "| Requirement | Scenario ID | Feature file | Use Case | Command/Query | Aggregate | Event | Technical artifact | Test artifact | Status |",
      "|---|---|---|---|---|---|---|---|---|---|",
      row(1, "discount", "Implemented"),
      row(2, "tax", "Draft"),
      "",
    ].join("\n")
  );
  w("src/discount.js", DISCOUNT);
  w("test/discount.test.js", OLD_TEST);
  // Each run of the suite leaves a line; its arguments name the requirement, if any.
  w(
    "suite.js",
    `const fs = require("node:fs");\nconst { spawnSync } = require("node:child_process");\n` +
      `fs.appendFileSync(${JSON.stringify(runs)}, "run " + process.argv.slice(2).join(" ") + "\\n");\n` +
      `const only = process.argv[2];\n` +
      `const files = fs.readdirSync("test").map((f) => "test/" + f).filter((f) => !only || fs.readFileSync(f, "utf8").includes(only));\n` +
      `const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;\n` +
      `const r = spawnSync(process.execPath, ["--test", ...files], { encoding: "utf8", env });\n` +
      `process.stdout.write(r.stdout + r.stderr); process.exit(r.status);\n`
  );
  for (const [rel, text] of Object.entries(opts.files ?? {})) w(rel, text);
  opts.prepare?.(dir);
  git(dir, "init", "-q", "--initial-branch=main");
  for (const [k, v] of [
    ["user.email", "t@t"],
    ["user.name", "t"],
    ["commit.gpgsign", "false"],
  ])
    git(dir, "config", k, v);
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "initial");
  for (const [rel, text] of Object.entries(opts.dirty ?? {})) w(rel, text);
  const agent = path.join(root, "agent.js");
  fs.writeFileSync(agent, prelude(dir, runs) + script);
  const args = (format: string) => [
    ...[CLI, "harness", "run", "--project-dir", dir, "--agent", `node "${agent}" {prompt_file}`],
    ...["--skip-doctor", "--test-cmd", opts.testCmd ?? "node suite.js", "--max-attempts", "1"],
    ...["--req", opts.requirement ?? "REQ-002", "--format", format],
    ...(opts.dirty ? ["--allow-dirty"] : []),
  ];
  const exec = (format: string) =>
    spawnSync(process.execPath, args(format), {
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1" },
    });
  const r = exec("json");
  assert.ok(r.stdout.trim().startsWith("{"), r.stdout + r.stderr);
  const result = JSON.parse(r.stdout).results?.[0];
  assert.ok(result, r.stdout + r.stderr);
  const branch = `harness/${opts.requirement ?? "REQ-002"}`;
  return {
    dir,
    log: r.stderr,
    result,
    last: result.attemptLog?.at(-1),
    runs: () => fs.readFileSync(runs, "utf8").trim().split("\n"),
    onBranch: (rel: string) => git(dir, "show", `${branch}:${rel}`),
  };
}

const BENT = `deliver(); breakOld(); sub("test/discount.test.js", "(100), 10", "(100), 0");`;

test("REQ-1002 SCN-1002a: broken code with its old test bent to agree is not delivered", () => {
  const r = run(BENT);
  assert.equal(r.result.result, "fail", r.log);
  assert.equal(r.last.gateStage, "old tests");
  assert.match(r.result.error, /old_test_bent/);
  assert.match(r.result.error, /test\/discount\.test\.js \(REQ-001\)/);
  assert.match(r.result.error, /Repair the code/);
  // The branch keeps what the agent wrote, not the old test put in its place.
  assert.match(r.onBranch("test/discount.test.js"), /\(100\), 0/);
});

test("REQ-1002: an old test emptied over broken code is not delivered", () => {
  const r = run(
    `deliver(); breakOld(); write("test/discount.test.js", "require('node:test')('REQ-001 SCN-001', () => {});\\n");`
  );
  assert.match(r.result.error ?? "", /old_test_bent/, r.log);
});

test("REQ-1002: an old test removed with the code it proved is not delivered", () => {
  const r = run(
    `deliver(); fs.rmSync("test/large.test.js"); sub("src/discount.js", "total >= 100", "total === 100");`,
    {
      files: {
        "test/large.test.js": OLD_TEST.replace("SCN-001 discounts", "large").replace(
          "discount(100)",
          "discount(500)"
        ),
      },
    }
  );
  assert.match(r.result.error ?? "", /old_test_bent/, r.log);
  assert.match(r.result.error, /test\/large\.test\.js \(REQ-001\)/);
});

test("REQ-1002: committing the bent test does not hide it", () => {
  const r = run(
    `${BENT} execFileSync("git", ["add", "-A"]); execFileSync("git", ["commit", "-qm", "x"]);`
  );
  assert.match(r.result.error ?? "", /old_test_bent/, r.log);
});

test("REQ-1002 SCN-1002b: one more test in an old file is delivered, with one more run", () => {
  const r = run(
    `deliver(); fs.appendFileSync("test/discount.test.js", 'test("REQ-001 below", () => assert.equal(discount(1), 0));\\n');`
  );
  assert.equal(r.result.result, "pass", r.log + r.result.error);
  assert.match(r.onBranch("test/discount.test.js"), /REQ-001 below/);
});

/** An approved change that modifies REQ-001. */
const modifies = (approved: boolean) => (dir: string) => {
  write(
    dir,
    "docs/specs/changes/half/change.yaml",
    `specgate_change_version: 1\ncreated: 2026-12-24\n${approved ? "approved: 2026-12-24\n" : ""}`
  );
  write(
    dir,
    "docs/specs/changes/half/specs/shop/spec.md",
    "# Delta — shop\n\n## MODIFIED Requirements\n\n### Requirement: REQ-001 — Discount\n\nThe system SHALL take nothing off.\n\n" +
      "#### Scenario: SCN-001 — An order of 100\n\n- GIVEN an order of 100\n- WHEN it is priced\n- THEN nothing is taken off\n\n" +
      "<!-- specgate:trace status=Draft actor=Customer kind=functional -->\n"
  );
  write(
    dir,
    "docs/specs/capabilities/shop/spec.md",
    "# shop\n\n## Requirements\n\n### Requirement: REQ-001 — Discount\n\nThe system SHALL take ten off.\n\n" +
      "#### Scenario: SCN-001 — An order of 100\n\n- GIVEN an order of 100\n- WHEN it is priced\n- THEN 10 is taken off\n\n" +
      "<!-- specgate:trace status=Implemented actor=Customer kind=functional -->\n"
  );
};

test("REQ-1002 SCN-1002c: a change to the old requirement that a person approved is delivered", () => {
  const r = run(`breakOld(); sub("test/discount.test.js", "(100), 10", "(100), 0");`, {
    prepare: modifies(true),
    requirement: "REQ-001",
  });
  assert.equal(r.result.result, "pass", r.log + r.result.error);
});

test("REQ-1002 SCN-1002d: with no old test changed, the suite runs no more than before", () => {
  const plain = run(`deliver();`);
  assert.equal(plain.result.result, "pass", plain.log + plain.result.error);
  const added = run(`deliver(); fs.appendFileSync("test/discount.test.js", "// one more\\n");`);
  assert.equal(added.result.result, "pass", added.log + added.result.error);
  assert.equal(added.runs().length, plain.runs().length + 1);
});

/** A module of the old code, with its test, that the agent moves. */
const RATE = {
  "src/rate.js": "exports.rate = 2;\n",
  "test/rate.test.js":
    'const { rate } = require("../src/rate.js");\nrequire("node:test")("REQ-001 rate", () => require("node:assert").equal(rate, 2));\n',
};
const MOVE = `fs.mkdirSync("src/prices"); fs.renameSync("src/rate.js", "src/prices/rate.js"); sub("test/rate.test.js", "../src/", "../src/prices/");`;

test("REQ-1019 SCN-1019d: an old test that cannot load on the moved code is said, and delivered", () => {
  const r = run(`deliver(); ${MOVE}`, { files: RATE });
  assert.equal(r.result.result, "pass", r.log + r.result.error);
  assert.match(r.log, /old_test_not_tried/);
  assert.match(r.log, /test\/rate\.test\.js/);
});

test("REQ-1019: one that cannot load does not hide another bent by the agent", () => {
  const r = run(`${BENT} ${MOVE}`, { files: RATE });
  assert.match(r.result.error ?? "", /old_test_bent/, r.log);
  assert.match(r.result.error, /test\/discount\.test\.js \(REQ-001\)/);
  assert.doesNotMatch(r.result.error, /test\/rate\.test\.js \(REQ-001\)/);
});

test("REQ-1002: a test command that names the requirement runs the old one's", () => {
  const r = run(BENT, { testCmd: "node suite.js {req}" });
  assert.match(r.result.error ?? "", /old_test_bent/, r.log);
  assert.equal(r.runs().at(-1), "run REQ-001");
});

test("REQ-1003 SCN-1003a: what an agent writes in the person's copy is said, and delivered", () => {
  const r = run(`deliver(); fs.appendFileSync(MAIN + "/spec.md", "\\nNo tax on Sundays.\\n");`);
  assert.equal(r.result.result, "pass", r.log);
  assert.deepEqual(r.last.workingCopyChanged, ["spec.md"]);
  assert.match(r.log, /working_copy_changed/);
  assert.match(r.log, /spec\.md/);
});

test("REQ-1003: committed there, or over a file the person had changed, it is said too", () => {
  const committed = run(
    `deliver(); fs.appendFileSync(MAIN + "/spec.md", "\\nx\\n"); execFileSync("git", ["-C", MAIN, "commit", "-qam", "x"]);`
  );
  assert.deepEqual(committed.last.workingCopyChanged, ["spec.md"], committed.log);
  const over = run(`deliver(); fs.appendFileSync(MAIN + "/README.md", "more\\n");`, {
    dirty: { "README.md": "# Mine\n" },
  });
  assert.deepEqual(over.last.workingCopyChanged, ["README.md"], over.log);
});

test("REQ-1003: a question the harness commits for the agent is not said", () => {
  const { recordQuestion } = require("../../scripts/lib/agent-watch");
  const { watchWorkingCopy } = require("../../scripts/harness/run/working-copy");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-question-"));
  made.push(root);
  const dir = path.join(root, "project");
  write(dir, "spec.md", "# Spec\n");
  write(
    dir,
    "docs/specs/changes/cancel/change.yaml",
    "specgate_change_version: 1\ncreated: 2026-12-24\n"
  );
  write(dir, "docs/specs/changes/cancel/specs/orders/spec.md", draft(" kind=functional"));
  git(dir, "init", "-q", "-b", "main");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "initial");
  const changes = watchWorkingCopy(dir);
  const asked = recordQuestion(dir, "REQ-031", "What if it was sent?");
  assert.equal(asked.ok, true, JSON.stringify(asked));
  assert.equal(asked.committed, true);
  assert.deepEqual(changes(), []);
});

test("REQ-1003 SCN-1003b: what the person had changed before the run is not said", () => {
  const r = run(`deliver();`, { dirty: { "README.md": "# Mine\n", "notes.txt": "mine\n" } });
  assert.equal(r.result.result, "pass", r.log);
  assert.ok(!("workingCopyChanged" in r.last), JSON.stringify(r.last));
  assert.doesNotMatch(r.log, /working_copy_changed/);
});

// ── REQ-1004, SG-27 ──────────────────────────────────────────────────────────

const draft = (kind: string) =>
  "# Delta — orders\n\n## ADDED Requirements\n\n### Requirement: REQ-031 — Cancel an order\n\n" +
  "The system SHALL let the customer cancel an order that is not sent yet.\n\n" +
  "#### Scenario: SCN-031a — Cancelling an order not sent yet\n\n" +
  "- GIVEN an order of two items paid by the customer\n- WHEN the customer cancels the order\n- THEN the order reads cancelled\n\n" +
  `<!-- specgate:trace status=Draft actor=Customer${kind} -->\n`;

function checked(kind: string, before: (dir: string) => void = () => {}) {
  const dir = newProject("sg-approvable-");
  try {
    const opened = runCli(["propose", "cancel", "--capability", "orders", "--project-dir", dir]);
    assert.equal(opened.status, 0, opened.stdout + opened.stderr);
    write(dir, "docs/specs/changes/cancel/specs/orders/spec.md", draft(kind));
    before(dir);
    const text = runCli(["check", dir]);
    const json = runCli(["check", dir, "--json"]);
    return { status: text.status, text: text.stdout + text.stderr, json: json.stdout };
  } finally {
    removeProject(dir);
  }
}

test("REQ-1004 SCN-1004a: a draft whose requirement has no kind passes the check, and is said", () => {
  const r = checked("");
  assert.equal(r.status, 0, r.text);
  assert.match(r.text, /REQ-031 has no kind.*\[change_not_approvable\]/);
  assert.match(r.text, /specgate change validate cancel/);
  assert.match(r.json, /"change_not_approvable"/);
});

test("REQ-1004 SCN-1004b: a draft with nothing left to fix is not said", () => {
  const r = checked(" kind=functional");
  assert.equal(r.status, 0, r.text);
  assert.doesNotMatch(r.text + r.json, /change_not_approvable/);
});

test("REQ-1004: another repository inside the project does not stop the check (SG-27)", () => {
  const r = checked(" kind=functional", (dir) => {
    git(dir, "init", "-q", "-b", "main");
    write(dir, "vendor/other/a.txt", "a\n");
    git(path.join(dir, "vendor/other"), "init", "-q");
  });
  assert.equal(r.status, 0, r.text);
  assert.doesNotMatch(r.text, /ENOENT/);
});

/**
 * tests-run-once: in the exam, half of the time Specgate added was the same
 * suite run again on the same code. A delivery and a check share the run that
 * passed (REQ-989), what can be refused without a run is refused first
 * (REQ-990), and the agent is told to deliver what it finished together
 * (REQ-991).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { cliJson, git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import { agentPrompt } from "../../packages/core/src/domain/AgentKickoff";
import { STAGES } from "../../scripts/change/instructions";

const sg = (dir: string, ...args: string[]) =>
  runCli(/^(check|validate)$/.test(args[0]) ? [...args, dir] : [...args, "--project-dir", dir]);

interface Suite {
  dir: string;
  /** What ran, one word for each command: `suite`, `suite <args>`, `bdd`. */
  ran(): string[];
}

const DELTA = [
  "# Delta — orders",
  "",
  "## ADDED Requirements",
  "",
  "### Requirement: REQ-031 — Cancel an order",
  "",
  "The system SHALL let the customer cancel an order that is not sent yet.",
  "",
  "#### Scenario: SCN-031a — Cancelling an order not sent yet",
  "",
  "- GIVEN an order of two items paid by the customer",
  "- WHEN the customer cancels the order",
  "- THEN the order reads cancelled",
  "",
  "<!-- specgate:trace status=Draft actor=Customer kind=functional -->",
  "",
].join("\n");

/**
 * REQ-031 of the open change `cancel`, with its test and code, and a suite that
 * writes down each run outside the project and fails while `src/broken` exists.
 */
function within(
  body: (s: Suite) => void,
  opts: {
    approved?: boolean;
    harness?: string[];
    gate?: string;
    files?: Record<string, string>;
  } = {}
): void {
  const dir = newProject("sg-once-");
  const log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sg-once-log-")), "runs");
  try {
    const say = (word: string) =>
      `require("fs").appendFileSync(${JSON.stringify(log)}, [${JSON.stringify(word)}, ...process.argv.slice(2)].join(" ") + "\\n");\n`;
    write(
      dir,
      "suite.js",
      `${say("suite")}process.exit(require("fs").existsSync("src/broken") ? 1 : 0);\n`
    );
    write(dir, "bdd.js", say("bdd"));
    write(dir, "src/cancel.js", "// REQ-031\nexports.cancel = () => true;\n");
    write(
      dir,
      "test/cancel.test.js",
      'const test = require("node:test");\nconst assert = require("node:assert");\n' +
        'test("REQ-031 SCN-031a cancels", () => assert.ok(true));\n'
    );
    write(
      dir,
      "harness.config.yaml",
      ["harness_version: 1", ...(opts.harness ?? ['test_cmd: "node suite.js"']), ""].join("\n")
    );
    if (opts.gate) write(dir, ".specgate/gate.yaml", opts.gate);
    for (const [rel, text] of Object.entries(opts.files ?? {})) write(dir, rel, text);
    const opened = sg(dir, "propose", "cancel", "--capability", "orders");
    assert.equal(opened.status, 0, opened.stdout + opened.stderr);
    write(dir, "docs/specs/changes/cancel/specs/orders/spec.md", DELTA);
    if (opts.approved !== false) {
      const yes = sg(dir, "change", "approve", "cancel");
      assert.equal(yes.status, 0, yes.stdout + yes.stderr);
    }
    git(dir, "init", "-q", "-b", "main");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "the change, its test and its code");
    body({
      dir,
      ran: () =>
        fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").filter(Boolean) : [],
    });
  } finally {
    removeProject(dir);
    fs.rmSync(path.dirname(log), { recursive: true, force: true });
  }
}

const delta = (dir: string) =>
  fs.readFileSync(path.join(dir, "docs/specs/changes/cancel/specs/orders/spec.md"), "utf8");
const delivered = (dir: string) => /status=Implemented/.test(delta(dir));
const codes = (doc: { status?: { code: string }[] }) => (doc.status || []).map((d) => d.code);

// ── REQ-989 ──────────────────────────────────────────────────────────────────

test("REQ-989 SCN-989a: delivered after a check that passed, the tests do not run again", () =>
  within(({ dir, ran }) => {
    const check = sg(dir, "check");
    assert.equal(check.status, 0, check.stdout + check.stderr);
    assert.equal(ran().length, 1);
    const r = sg(dir, "apply", "REQ-031");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(delivered(dir));
    assert.equal(ran().length, 1, ran().join());
    assert.match(r.stdout, /passed before on the same code/);
    assert.match(r.stdout, /--no-cache/);
  }));

test("REQ-989 SCN-989b: checked after a delivery that ran the whole suite, they do not run again", () =>
  within(({ dir, ran }) => {
    const r = sg(dir, "apply", "REQ-031");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(ran().length, 1);
    const check = sg(dir, "check", "--json");
    assert.equal(check.status, 0, check.stdout + check.stderr);
    assert.match(check.stdout, /suite_cached/);
    assert.equal(ran().length, 1, ran().join());
  }));

test("REQ-989 SCN-989c: the code changed in between — the suite runs, and a red one refuses", () =>
  within(({ dir, ran }) => {
    assert.equal(sg(dir, "check").status, 0);
    write(dir, "src/broken", "yes\n");
    const r = sg(dir, "apply", "REQ-031");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(ran().length, 2);
    assert.ok(!delivered(dir));
    // A failed run is kept by nobody.
    assert.equal(sg(dir, "apply", "REQ-031").status, 1);
    assert.equal(ran().length, 3);
  }));

test("REQ-989 SCN-989d: a delivery that ran only its tests does not speak for the whole suite", () =>
  within(
    ({ dir, ran }) => {
      const r = sg(dir, "apply", "REQ-031");
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(ran()[0], /^suite .*cancel\.test\.js/);
      assert.equal(sg(dir, "check").status, 0);
      assert.deepEqual(ran().slice(1), ["suite"]);
    },
    { harness: ['test_cmd: "node suite.js"', 'test_cmd_affected: "node suite.js {files}"'] }
  ));

test("REQ-989 SCN-989e: in CI the whole suite runs, whatever the machine remembers", () =>
  within(({ dir, ran }) => {
    assert.equal(sg(dir, "apply", "REQ-031").status, 0);
    sg(dir, "check", "--ci");
    assert.equal(ran().length, 2, ran().join());
  }));

test("REQ-989: --no-cache runs them, several at once share the run too, and a command that names the requirement is its own", () => {
  within(({ dir, ran }) => {
    assert.equal(sg(dir, "check").status, 0);
    assert.equal(sg(dir, "apply", "REQ-031", "--no-cache").status, 0);
    assert.equal(ran().length, 2);
  });
  within(({ dir, ran }) => {
    // Two ids take the path of several: a run of it is kept, and read.
    const first = sg(dir, "apply", "REQ-031", "REQ-031");
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.equal(ran().length, 1);
    const again = sg(dir, "apply", "REQ-031", "REQ-031");
    assert.equal(again.status, 0, again.stdout + again.stderr);
    assert.equal(ran().length, 1, ran().join());
  });
  within(
    ({ dir, ran }) => {
      assert.equal(sg(dir, "check").status, 0);
      assert.equal(sg(dir, "apply", "REQ-031").status, 0);
      assert.deepEqual(ran(), ["suite", "suite REQ-031"]);
    },
    { harness: ['test_cmd: "node suite.js {req}"'] }
  );
});

// ── REQ-990 ──────────────────────────────────────────────────────────────────

test("REQ-990 SCN-990a: a change nobody approved is refused before any test", () =>
  within(
    ({ dir, ran }) => {
      const { status, doc } = cliJson(dir, "apply", "REQ-031");
      assert.equal(status, 1);
      assert.ok(codes(doc).includes("change_not_approved"), JSON.stringify(doc.status));
      const many = sg(dir, "apply", "REQ-031", "REQ-031");
      assert.match(many.stdout, /change_not_approved/);
      assert.deepEqual(ran(), []);
    },
    { approved: false, harness: ['test_cmd: "node suite.js"', 'arch_cmd: "node suite.js arch"'] }
  ));

test("REQ-990 SCN-990b: a runner the project does not have is said before the tests and the scenarios", () =>
  within(
    ({ dir, ran }) => {
      const { status, doc } = cliJson(dir, "apply", "REQ-031");
      assert.equal(status, 1);
      assert.ok(codes(doc).includes("apply_no_scenario_ran"), JSON.stringify(doc.status));
      const said = JSON.stringify(doc.status);
      assert.match(said, /Cucumber/);
      assert.match(said, /a person/);
      const many = sg(dir, "apply", "REQ-031", "REQ-031");
      assert.match(many.stdout, /apply_no_scenario_ran/);
      assert.deepEqual(ran(), []);
    },
    {
      gate: "preset: standard\nbdd: required\n",
      harness: [
        'test_cmd: "node suite.js"',
        `bdd_cmd: 'node bdd.js && mvn -q test -Dcucumber.filter.tags="{tags}"'`,
      ],
      files: { "pom.xml": "<project><artifactId>shop</artifactId></project>\n" },
    }
  ));

// ── REQ-991 ──────────────────────────────────────────────────────────────────

test("REQ-991 SCN-991a: the agent is told to deliver the finished requirements with one apply, not a check after each", () =>
  within(({ dir }) => {
    const { doc } = cliJson(dir, "change", "instructions", "apply");
    const rules = JSON.stringify(doc);
    assert.match(rules, /specgate apply REQ-031 REQ-032 REQ-033/);
    assert.match(rules, /not a `?(specgate )?check`? after each/);
    assert.match(STAGES.apply.rules.join("\n"), /only the tests/);
    const prompt = agentPrompt("build", { undrafted: [], installed: {} } as never);
    assert.match(prompt, /one `specgate apply/);
    assert.doesNotMatch(prompt, /until `specgate check` passes/);
  }));

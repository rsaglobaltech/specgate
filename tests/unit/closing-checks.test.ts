/**
 * REQ-996 — no change is closed without the whole suite: a delivery may run
 * only its requirement's own tests.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";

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

interface Project {
  dir: string;
  sg(...args: string[]): { status: number | null; out: string };
  archive(...args: string[]): { status: number | null; codes: string[]; text: string };
  /** The commands that ran, in order. */
  ran(): string[];
  open(): boolean;
}

/** REQ-031 delivered by its own test alone; the suite fails while `src/broken` exists. */
function delivered(
  body: (p: Project) => void,
  opts: { harness?: string[]; files?: Record<string, string>; gate?: string } = {}
): void {
  const dir = newProject("sg-close-");
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), "sg-close-log-"));
  const log = path.join(logDir, "runs");
  const sg = (...args: string[]) => {
    const r = runCli(args[0] === "check" ? [...args, dir] : [...args, "--project-dir", dir]);
    return { status: r.status, out: r.stdout + r.stderr };
  };
  try {
    const tool = (word: string, breaks: string) =>
      `require("fs").appendFileSync(${JSON.stringify(log)}, "${word}\\n");\n` +
      `if (require("fs").existsSync("${breaks}")) { console.log("${word} is red"); process.exit(1); }\n`;
    write(dir, "suite.js", tool("suite", "src/broken"));
    write(dir, "own.js", tool("own", "never"));
    write(dir, "bdd.js", tool("bdd", "src/broken-scenario"));
    write(dir, "ci.js", tool("ci", "src/broken-ci"));
    write(dir, "src/cancel.js", "// REQ-031\nexports.cancel = () => true;\n");
    write(
      dir,
      "test/cancel.test.js",
      'require("node:test")("REQ-031 SCN-031a cancels", () => {});\n'
    );
    write(
      dir,
      "harness.config.yaml",
      [
        "harness_version: 1",
        'test_cmd: "node suite.js"',
        'test_cmd_affected: "node own.js {files}"',
        ...(opts.harness ?? []),
        "",
      ].join("\n")
    );
    if (opts.gate) write(dir, ".specgate/gate.yaml", opts.gate);
    for (const [rel, text] of Object.entries(opts.files ?? {})) write(dir, rel, text);
    const must = (...args: string[]) => {
      const r = sg(...args);
      assert.equal(r.status, 0, `${args.join(" ")}\n${r.out}`);
    };
    must("propose", "cancel", "--capability", "orders");
    write(dir, "docs/specs/changes/cancel/specs/orders/spec.md", DELTA);
    must("change", "approve", "cancel");
    git(dir, "init", "-q", "-b", "main");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "the change, its test and its code");
    must("apply", "REQ-031");
    body({
      dir,
      sg,
      archive: (...args) => {
        const r = sg("archive", "cancel", "--json", ...args);
        const doc = JSON.parse(r.out.slice(r.out.indexOf("{")));
        const all = [...(doc.status || []), ...(doc.archive?.warnings || [])];
        return {
          status: r.status,
          codes: all.map((d: { code: string }) => d.code),
          text: all
            .map((d: { message: string; fix?: string }) => `${d.message} ${d.fix}`)
            .join("\n"),
        };
      },
      ran: () =>
        fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").filter(Boolean) : [],
      open: () => fs.existsSync(path.join(dir, "docs/specs/changes/cancel")),
    });
  } finally {
    removeProject(dir);
    fs.rmSync(logDir, { recursive: true, force: true });
  }
}
const count = (p: Project, word: string) => p.ran().filter((w) => w === word).length;

test("REQ-996 SCN-996a: a failure the delivery did not run keeps the change open", () =>
  delivered((p) => {
    assert.equal(count(p, "suite"), 0, "the delivery ran its own test alone");
    write(p.dir, "src/broken", "");
    const r = p.archive();
    assert.notEqual(r.status, 0);
    assert.ok(r.codes.includes("archive_suite_failed"), r.codes.join());
    assert.match(r.text, /node suite\.js/);
    assert.ok(p.open());
    // Not by force either, and what it printed is shown.
    const forced = p.sg("archive", "cancel", "--force");
    assert.notEqual(forced.status, 0);
    assert.match(forced.out, /suite is red/);
    assert.ok(p.open());
    fs.rmSync(path.join(p.dir, "src/broken"));
    assert.equal(p.archive().status, 0);
    assert.ok(!p.open());
  }));

test("REQ-996 SCN-996b: what a check passed on the same code does not run again", () =>
  delivered((p) => {
    const check = p.sg("check");
    assert.equal(check.status, 0, check.out);
    assert.equal(count(p, "suite"), 1);
    const r = p.archive();
    assert.equal(r.status, 0, r.text);
    assert.ok(!p.open());
    assert.equal(count(p, "suite"), 1);
  }));

test("REQ-996: a dry run runs nothing", () =>
  delivered((p) => {
    write(p.dir, "src/broken", "");
    assert.equal(p.archive("--dry-run").status, 0);
    assert.equal(count(p, "suite"), 0);
  }));

const CI = ["checks:", "  - name: e2e", '    run: "node ci.js"', "    when: ci"];

test("REQ-996: a check kept for CI that fails is named, and once passed is kept", () =>
  delivered(
    (p) => {
      write(p.dir, "src/broken-ci", "");
      const red = p.archive();
      assert.ok(red.codes.includes("archive_suite_failed"), red.text);
      assert.match(red.text, /CI check e2e/);
      assert.equal(count(p, "suite"), 1);
      assert.ok(p.open());
      fs.rmSync(path.join(p.dir, "src/broken-ci"));
      assert.equal(p.archive().status, 0);
      assert.equal(count(p, "ci"), 2);
    },
    { harness: CI }
  ));

test("REQ-996: a check whose tool is not here is said, and does not stop the close", () =>
  delivered(
    (p) => {
      const r = p.archive();
      assert.equal(r.status, 0, r.text);
      assert.ok(r.codes.includes("archive_check_not_run"), r.codes.join());
    },
    { harness: [...CI, "    env: [SG_TEST_NO_SUCH_VARIABLE]"] }
  ));

test("REQ-996: the scenarios of what is delivered run too, where the gate requires them", () =>
  delivered(
    (p) => {
      write(p.dir, "src/broken-scenario", "");
      const r = p.archive();
      assert.ok(r.codes.includes("archive_suite_failed"), r.text);
      assert.match(r.text, /scenarios of .*REQ-031/);
      assert.ok(p.open());
    },
    { harness: ['bdd_cmd: "node bdd.js {tags}"'], gate: "bdd: required\n" }
  ));

const PLAYWRIGHT = { "playwright.config.ts": "export default {};\n" };

test("REQ-996 SCN-996c: end-to-end tests nobody runs are said, and the change closes", () =>
  delivered(
    (p) => {
      const r = p.archive();
      assert.equal(r.status, 0, r.text);
      assert.ok(r.codes.includes("e2e_not_run"), r.codes.join());
      assert.match(r.text, /harness\.config\.yaml/);
      assert.ok(!p.open());
    },
    { files: PLAYWRIGHT }
  ));

test("REQ-996: end-to-end tests run through a package script are not said", () =>
  delivered(
    (p) => {
      const r = p.archive();
      assert.equal(r.status, 0, r.text);
      assert.ok(!r.codes.includes("e2e_not_run"), r.codes.join());
    },
    {
      files: {
        ...PLAYWRIGHT,
        "package.json": JSON.stringify({
          scripts: { all: "npm run e2e", e2e: "node ci.js && echo playwright test" },
        }),
      },
      harness: [CI[0], CI[1], '    run: "npm run all"', "    when: ci"],
    }
  ));

"use strict";

/**
 * clear-results: an answer on the screen says what happened. `quality init`
 * names the checks it left off (REQ-1021), and `apply` says "Implemented" only
 * of what it delivered (REQ-1022).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
import { cli } from "../helpers/cli";

const made: string[] = [];
test.after(() => {
  for (const d of made)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/** A folder with these files. */
function folder(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-clear-"));
  made.push(dir);
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}

const NODE_TEST = { "package.json": '{"name":"shop","scripts":{"test":"node --test"}}' };
const init = (dir: string, level: string, ...more: string[]) =>
  cli("quality", "init", "--level", level, "--project-dir", dir, ...more);
const off = (dir: string, level: string) =>
  JSON.parse(init(dir, level, "--json").stdout).quality.off as { check: string; reason: string }[];

test("REQ-1021 SCN-1021a: a project tested with node --test is told what is not on", () => {
  const r = init(folder(NODE_TEST), "strict");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Not on/);
  assert.match(r.stdout, /coverage\s+needs Vitest or Jest/i);
  assert.match(r.stdout, /mutation\s+needs Vitest or Jest/i);
  assert.match(r.stdout, /a test that checks nothing is not found/i);
  assert.doesNotMatch(r.stdout, /uncomment:|sonar/i);
});

test("REQ-1021 SCN-1021b: in another language the two checks do not exist, and no npm package is named", () => {
  const dir = folder({ "pyproject.toml": '[project]\nname = "shop"\n', "app.py": "x = 1\n" });
  const r = init(dir, "strict");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /coverage\s+does not exist for this project/i);
  assert.match(r.stdout, /mutation\s+does not exist for this project/i);
  assert.match(r.stdout, /a test that checks nothing is not found/i);
  assert.doesNotMatch(r.stdout, /vitest|jest|stryker|package-lock|· node/i);
  const written = fs.readFileSync(path.join(dir, "harness.config.yaml"), "utf8");
  assert.doesNotMatch(written, /vitest|stryker|package-lock/i, "nor in the file");
  assert.match(written, /^ {2}- name: secrets$/m);
});

test("REQ-1021 SCN-1021c: with their tools installed, neither is named", () => {
  const dir = folder({
    "package.json": JSON.stringify({
      name: "shop",
      devDependencies: {
        vitest: "4",
        "@vitest/coverage-v8": "4",
        "@stryker-mutator/core": "9",
        "@stryker-mutator/vitest-runner": "9",
        typescript: "5",
        eslint: "9",
      },
    }),
    "tsconfig.json": "{}",
    "package-lock.json": "{}",
  });
  const r = init(dir, "strict");
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /Not on|is not found/);
  assert.match(r.stdout, /mutation/);
  assert.deepEqual(
    off(folder({ ...NODE_TEST, "package-lock.json": "{}" }), "basic")
      .map((o) => o.check)
      .includes("mutation"),
    false,
    "basic has no mutation to miss"
  );
});

test("REQ-1021 SCN-1021d: a program reads the same list, with each reason", () => {
  const list = off(folder(NODE_TEST), "strict");
  assert.deepEqual(list.map((o) => o.check).sort(), [
    "coverage",
    "dependencies",
    "lint",
    "mutation",
    "types",
  ]);
  for (const o of list)
    assert.ok(o.reason.length > 10 && !/uncomment|once|;/.test(o.reason), o.reason);
});

test("REQ-1021: a Maven project without PIT is told what mutation needs", () => {
  const list = off(folder({ "pom.xml": "<project/>" }), "strict");
  assert.deepEqual(
    list.map((o) => o.check),
    ["mutation"]
  );
  assert.match(list[0].reason, /pitest-maven/);
});

test("REQ-1021: in a monorepo each folder is said, and what is written keeps its names", () => {
  const dir = folder({
    "apps/api/package.json": '{"name":"api"}',
    "apps/web/package.json": '{"name":"web","devDependencies":{"typescript":"5"}}',
    "apps/web/tsconfig.json": "{}",
  });
  const list = off(dir, "basic");
  assert.ok(list.some((o) => o.check === "types" && /tsconfig.*apps\/api/.test(o.reason)));
  assert.ok(!list.some((o) => o.check === "types" && /apps\/web/.test(o.reason)));
  const written = fs.readFileSync(path.join(dir, "harness.config.yaml"), "utf8");
  assert.match(written, /^ {2}- name: types$/m);
});

/** An adopted project with REQ-002 and REQ-003 written; the test names REQ-002, and passes or not. */
function project(green: boolean): string {
  const dir = folder({
    "package.json": '{"name":"d","version":"1.0.0"}',
    "lib/index.js": "module.exports = {};\n",
    "test/a.test.js": `// REQ-002 SCN-002\nrequire("node:test")("REQ-002 SCN-002", () => {});\n`,
  });
  assert.equal(cli("adopt", "--project-dir", dir, "--no-capabilities").status, 0);
  for (const title of ["Totals are rounded half-up", "Orders carry a number"])
    assert.equal(cli("new", title, "--project-dir", dir).status, 0);
  const edit = (rel: string, change: (t: string) => string) => {
    const file = path.join(dir, rel);
    fs.writeFileSync(file, change(fs.readFileSync(file, "utf8")));
  };
  edit("spec.md", (t) =>
    t
      .replace(/The system MUST satisfy: (.*)$/gm, "The system MUST do this for each order: $1")
      .replace(/^> Written by Specgate\..*$/gm, "")
  );
  for (const f of ["totals-are-rounded-half-up", "orders-carry-a-number"])
    edit(`features/${f}.feature`, (t) =>
      t
        .replace("<the state before the action>", "an order of 10.005 EUR")
        .replace("<the action under test>", "the invoice is written")
        .replace("<the observable outcome>", "the invoice shows 10.01 EUR")
    );
  const cmd = `node -e "process.exit(${green ? 0 : 1})"`;
  assert.equal(cli("config", "set", "test_cmd", cmd, "--project-dir", dir).status, 0);
  return dir;
}

const heading = (out: string) => out.split("\n").find((l) => l.includes("specgate ·")) || "";

test("REQ-1022 SCN-1022a: a delivery refused for a red test never reads as Implemented", () => {
  const r = cli("apply", "REQ-002", "--project-dir", project(false));
  assert.notEqual(r.status, 0);
  assert.match(heading(r.stdout), /apply REQ-002/);
  assert.doesNotMatch(r.stdout, /Implemented/);
  assert.match(r.stderr, /REQ-002.*not marked Implemented/);
});

test("REQ-1022 SCN-1022b: a delivery says so after its checks, not before", () => {
  const r = cli("apply", "REQ-002", "--project-dir", project(true));
  assert.equal(r.status, 0, r.stderr);
  assert.match(heading(r.stdout), /apply REQ-002/);
  assert.doesNotMatch(heading(r.stdout), /Implemented/);
  assert.match(r.stdout, /REQ-002 → Implemented/);
});

test("REQ-1022 SCN-1022c: of two, only the one delivered is Implemented", () => {
  const r = cli("apply", "REQ-002", "REQ-003", "--project-dir", project(true));
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(heading(r.stdout), /Implemented/);
  assert.match(r.stdout, /REQ-002 → Implemented/);
  assert.doesNotMatch(r.stdout, /REQ-003 → Implemented/);
  assert.match(r.stdout, /REQ-003 not marked Implemented/);
});

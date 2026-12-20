"use strict";

/**
 * REQ-940…REQ-942 — the baseline only shrinks unless a check is accepted, a
 * renamed file keeps its debt, and coverage is matched by full path (#621).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ROOT_DIR = require("node:path").resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const NL = String.fromCharCode(10);

const { readSarif, newFindings } = require("../../packages/core/src/domain/Sarif");
const {
  diffCoverage,
  readLcov,
  readCobertura,
} = require("../../packages/core/src/domain/ChangeMeasures");

const madeDirs: string[] = [];
require("node:test").after(() => {
  for (const d of madeDirs)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/** A fake scanner: one finding per line of `file` that says "eval(". */
const scanner = (file: string) => `
const fs = require("fs");
const lines = fs.readFileSync(${JSON.stringify(file)}, "utf8").split(String.fromCharCode(10));
const results = [];
lines.forEach((l, i) => {
  if (l.includes("eval(")) results.push({
    ruleId: "no-eval",
    level: "error",
    message: { text: "eval is dangerous" },
    locations: [{ physicalLocation: { artifactLocation: { uri: ${JSON.stringify(file)} }, region: { startLine: i + 1 } } }],
  });
});
fs.mkdirSync(".specgate/quality", { recursive: true });
fs.writeFileSync(".specgate/quality/scan.sarif", JSON.stringify({ version: "2.1.0", runs: [{ results }] }));
process.exit(results.length ? 1 : 0);
`;

function project(file: string, text: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-honest-"));
  madeDirs.push(dir);
  const w = (rel: string, body: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  };
  w("spec.md", "# Spec" + NL);
  w("scan.js", scanner(file));
  w(file, text);
  w(
    "harness.config.yaml",
    [
      "harness_version: 1",
      "checks:",
      "  - name: semgrep",
      '    run: "node scan.js"',
      "    runner: local",
      "    sarif: .specgate/quality/scan.sarif",
      "    scope: all",
      "",
    ].join(NL)
  );
  return { dir, w };
}

const sg = (dir: string, ...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args, "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
const json = (r: { stdout: string }) => JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
const listed = (dir: string) =>
  JSON.parse(fs.readFileSync(path.join(dir, ".specgate/quality-baseline.json"), "utf8")).checks
    .semgrep;

// A and B far apart, so changing one leaves the other's neighbours alone.
const AB = ["a1;", "eval(x);", "a2;", "", "b1;", "eval(y);", "b2;", ""].join(NL);
const BC = [
  "a1;",
  "x1;",
  "a2;",
  "",
  "b1;",
  "eval(y);",
  "b2;",
  "",
  "c1;",
  "eval(z);",
  "c2;",
  "",
].join(NL);

test("REQ-940 SCN-940a: a new finding is not recorded by a plain re-take", () => {
  const { dir, w } = project("src/a.js", AB);
  assert.equal(sg(dir, "quality", "baseline").status, 0);
  const before = listed(dir);
  assert.equal(before.length, 2);
  w("src/a.js", BC);
  const r = sg(dir, "quality", "baseline", "--json");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const after = listed(dir);
  assert.equal(after.length, 1, JSON.stringify(after));
  assert.ok(before.includes(after[0]), "the one kept is B, from the first list");
  const c = json(r).quality.checks[0];
  assert.deepEqual([c.kept, c.fixed, c.unrecorded], [1, 1, 1], JSON.stringify(c));
  const human = sg(dir, "quality", "baseline");
  assert.match(human.stdout, /--accept semgrep/);
});

test("REQ-940 SCN-940b: accepting a check records it whole", () => {
  const { dir, w } = project("src/a.js", AB);
  assert.equal(sg(dir, "quality", "baseline").status, 0);
  w("src/a.js", BC);
  const r = sg(dir, "quality", "baseline", "--accept", "semgrep", "--json");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(listed(dir).length, 2);
});

test("REQ-941 SCN-941a: a renamed file's debt passes", () => {
  const { dir } = project("src/old.js", AB);
  const git = (...a: string[]) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "T");
  assert.equal(sg(dir, "quality", "baseline").status, 0);
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  git("checkout", "-q", "-b", "feature/rename");
  git("mv", "src/old.js", "src/new.js");
  fs.writeFileSync(path.join(dir, "scan.js"), scanner("src/new.js"));
  git("commit", "-q", "-am", "rename");
  const r = spawnSync(process.execPath, [CLI, "quality", "run", "--json", "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", SPECGATE_BASE: "main" },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(json(r).quality.outcomes[0].findings.baselined, 2);
});

test("REQ-941: the old path counts only for a file that was renamed", () => {
  const f = { rule: "r", level: "error", path: "src/new.js", line: 1, message: "m" };
  const baseline = { version: 1, checks: { c: ["r|src/old.js|h"] } };
  const moved = newFindings([{ ...f, fingerprint: "r|src/new.js|h" }], baseline, "c", null, {
    "src/new.js": "src/old.js",
  });
  assert.equal(moved.baselined, 1);
  const other = newFindings([{ ...f, fingerprint: "r|src/new.js|h" }], baseline, "c", null, {});
  assert.equal(other.fresh.length, 1);
});

test("REQ-941 SCN-941b: a tool's fingerprints are read", () => {
  const doc = {
    version: "2.1.0",
    runs: [
      {
        results: [
          {
            ruleId: "r",
            message: { text: "m" },
            locations: [
              { physicalLocation: { artifactLocation: { uri: "a.js" }, region: { startLine: 1 } } },
            ],
            fingerprints: { "tool/v1": "abc123" },
          },
        ],
      },
    ],
  };
  const [f] = readSarif(JSON.stringify(doc), "/p", () => ["x"]);
  assert.match(f.fingerprint, /abc123/);
});

test("REQ-942 SCN-942a: two files named alike are measured apart", () => {
  const lcov = [
    "SF:src/a/index.ts",
    "DA:1,1",
    "end_of_record",
    "SF:src/b/index.ts",
    "DA:1,0",
    "end_of_record",
  ].join(NL);
  const changed = new Map([
    ["src/a/index.ts", new Set([1])],
    ["src/b/index.ts", new Set([1])],
  ]);
  const m = diffCoverage(changed, readLcov(lcov));
  assert.deepEqual(m.misses, ["src/b/index.ts:1 not run by any test"]);
});

test("REQ-942 SCN-942b: an ambiguous entry is not guessed", () => {
  const xml =
    '<coverage><packages><package><classes><class filename="index.ts"><lines>' +
    '<line number="1" hits="1"/></lines></class></classes></package></packages></coverage>';
  const changed = new Map([
    ["src/a/index.ts", new Set([1])],
    ["src/b/index.ts", new Set([1])],
  ]);
  const m = diffCoverage(changed, readCobertura(xml));
  assert.equal(m.total, 0);
  assert.deepEqual(m.unmeasured, ["src/a/index.ts", "src/b/index.ts"]);
});

test("REQ-223: every uncovered line is in the JSON", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-misses-"));
  madeDirs.push(dir);
  const git = (...a: string[]) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  fs.writeFileSync(path.join(dir, "spec.md"), "# Spec" + NL);
  fs.writeFileSync(
    path.join(dir, "harness.config.yaml"),
    [
      "harness_version: 1",
      "checks:",
      "  - name: measure",
      '    run: "node -e 0"',
      "    runner: local",
      "    report: lcov:lcov.info",
      "",
    ].join(NL)
  );
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.com");
  git("config", "user.name", "T");
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  git("checkout", "-q", "-b", "feature/x");
  const n = 25;
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(
    path.join(dir, "src/a.js"),
    Array.from({ length: n }, (_, i) => `f(${i});`).join(NL) + NL
  );
  fs.writeFileSync(
    path.join(dir, "lcov.info"),
    ["SF:src/a.js", ...Array.from({ length: n }, (_, i) => `DA:${i + 1},0`), "end_of_record"].join(
      NL
    )
  );
  const r = spawnSync(process.execPath, [CLI, "quality", "run", "--json", "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", SPECGATE_BASE: "main" },
  });
  const m = json(r).quality.outcomes[0].measure;
  assert.equal(m.misses.length, n, JSON.stringify(m));
});

test("REQ-941: a baseline written before fingerprints were read still matches", () => {
  const result = {
    ruleId: "r",
    message: { text: "m" },
    locations: [
      { physicalLocation: { artifactLocation: { uri: "a.js" }, region: { startLine: 1 } } },
    ],
  };
  const lines = () => ["eval(x);"];
  const [old] = readSarif(JSON.stringify({ runs: [{ results: [result] }] }), "/p", lines);
  const [now] = readSarif(
    JSON.stringify({ runs: [{ results: [{ ...result, fingerprints: { "t/v1": "abc" } }] }] }),
    "/p",
    lines
  );
  const baseline = { version: 1, checks: { c: [old.fingerprint] } };
  assert.equal(newFindings([now], baseline, "c", null).baselined, 1);
});

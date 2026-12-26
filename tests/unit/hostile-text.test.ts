/**
 * hostile-text REQ-1011, REQ-1012: text and patterns that others write do not
 * leave the gate hanging.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as path from "node:path";
import { git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
import { globMatches } from "../../packages/core/src/domain/Glob";
import { inPrinciple } from "../../packages/core/src/domain/Principles";
import { matchesGlob } from "../../packages/core/src/domain/WriteScope";
import { branchMatches } from "../../scripts/lib/gate-branch";
import { waiverFor } from "../../scripts/lib/gate-waivers";
import { steering } from "../../scripts/lib/steering";

const MANY = 200_000;

function withProject(body: (dir: string) => void): void {
  const dir = newProject("sg-hostile-");
  try {
    body(dir);
  } finally {
    removeProject(dir);
  }
}

/** How long `check` takes in a project, whatever it answers; it must answer. */
function timed(dir: string): number {
  const started = Date.now();
  const r = runCli(["check", dir, "--json"]);
  assert.notEqual(r.status, null, "check was stopped: it did not answer");
  assert.ok(JSON.parse(r.stdout).stages, r.stdout.slice(0, 300) + r.stderr.slice(0, 300));
  return Date.now() - started;
}

test("REQ-1011 SCN-1011a: 200,000 repeated characters in spec.md or a feature do not hang check", () =>
  withProject((dir) => {
    const usual = timed(dir);
    const feature = "features/core/health.feature";
    const files = ["spec.md", feature].map((f) => [f, path.join(dir, f)] as const);
    const before = files.map(([, at]) => fs.readFileSync(at, "utf8"));
    for (const unit of ["\n", " ", "1", "#", "<!--", "“"]) {
      const text = unit.repeat(MANY / unit.length);
      // Both files at once: twice the text, half the runs.
      files.forEach(([, at], i) => fs.writeFileSync(at, `${before[i]}\n${text}x\n`));
      const took = timed(dir) - usual;
      assert.ok(took < 10_000, `${JSON.stringify(unit)}: ${took} ms more`);
    }
  }));

test("REQ-1011 SCN-1011b: a marker with the tool's first name is still found", () =>
  withProject((dir) => {
    const spec = path.join(dir, "spec.md");
    for (const marker of [
      "<!-- csda:trace x -->",
      "  \t<!--\n csda:trace x -->",
      "\n\n\n# csda: x",
    ]) {
      const was = fs.readFileSync(spec, "utf8");
      fs.writeFileSync(spec, `${was}\n${marker}\n`);
      const r = runCli(["check", dir]);
      assert.notEqual(r.status, 0);
      assert.match(r.stdout + r.stderr, /old format/);
      fs.writeFileSync(spec, was);
    }
  }));

test("REQ-1012 SCN-1012a: a principle's pattern that does not end is stopped and named", () =>
  withProject((dir) => {
    const rules = (level: string) =>
      `# Principles\n\n## P1 — Never ends\n\n<!-- specgate:principle forbid="(a+)+$" in="src/**"${level} -->\n\n` +
      '## P2 — No price\n\n<!-- specgate:principle forbid="price" in="src/**" -->\n';
    write(dir, "docs/specs/principles.md", rules(""));
    write(dir, "src/x.js", `// price\n${"a".repeat(40)}!\n`);
    git(dir, "init", "-q");
    git(dir, "add", "-A");
    const found = steering(dir).findings;
    assert.deepEqual(
      found.map((f) => [f.code, f.severity, f.target]),
      [
        ["principle_too_slow", "error", "P1"],
        ["principle_failed", "error", "P2"],
      ]
    );
    assert.match(found[0].message, /src\/x\.js/);
    write(dir, "docs/specs/principles.md", rules(" level=warn"));
    assert.equal(steering(dir).findings[0].severity, "warning");
  }));

test("REQ-1012 SCN-1012b: names with many wildcards are matched at once", () => {
  const started = Date.now();
  const [glob, name] = [`${"*a".repeat(30)}b`, "a".repeat(200)];
  assert.equal(branchMatches(glob, name), false);
  assert.equal(matchesGlob(name, glob.replace(/\*/g, "**")), false);
  assert.equal(inPrinciple(`${"**/".repeat(30)}b`, `${"a/".repeat(100)}c`), false);
  assert.equal(globMatches(glob, name, { flat: true, ignoreCase: true }), false);
  assert.ok(Date.now() - started < 2000);
});

test("REQ-1012 SCN-1012c: the names of the guides match what they matched", () => {
  for (const [glob, name, is] of [
    ["release/*", "release/1.0", true],
    ["release/*", "release/1.0/fix", false],
    ["release/**", "release/1.0/fix", true],
    ["main", "maintenance", false],
    ["fix?", "fixa", false],
    ["v1.0", "v1x0", false],
  ] as Array<[string, string, boolean]>)
    assert.equal(branchMatches(glob, name), is, `branch ${glob} ${name}`);
  for (const [glob, file, is] of [
    ["src/**", "src/a/b.ts", true],
    ["src/**", "lib/src/a.ts", false],
    ["*.ts", "a.ts", true],
    ["*.ts", "src/a.ts", false],
    ["apps/*/src/**", "apps/web/src/a.ts", true],
    ["**/a.ts", "a.ts", true],
    ["a?.ts", "ab.ts", true],
  ] as Array<[string, string, boolean]>)
    assert.equal(inPrinciple(glob, file), is, `principle ${glob} ${file}`);
  for (const [glob, file, is] of [
    ["docs/specs/**", "docs/specs", true],
    ["features/**/*.feature", "features/a.feature", true],
    ["features/**/*.feature", "features/x/y/a.feature", true],
    ["features/**/*.feature", "features/a.md", false],
    ["**/x", "ax", false],
    ["./spec.md", "spec.md", true],
  ] as Array<[string, string, boolean]>)
    assert.equal(matchesGlob(file, glob), is, `scope ${glob} ${file}`);
  const waiver = {
    rule: "links",
    file: "features/*.feature",
    reason: "r",
    owner: "o",
    expires: "2999-01-01",
  };
  const finding = (file: string) => ({ severity: "error" as const, code: "x", message: "m", file });
  assert.ok(waiverFor([waiver as never], "links", finding("features/a.feature") as never));
  assert.equal(
    waiverFor([waiver as never], "links", finding("features/b/a.feature") as never),
    undefined
  );
});

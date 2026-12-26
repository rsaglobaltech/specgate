/**
 * The gate's policy per branch, waivers with an expiry, and the findings as
 * GitHub annotations and SARIF (change `gate-policy-waivers`, issue #546).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import type { TestContext } from "node:test";
import { describePolicy, parseGatePolicy, readGatePolicy } from "../../scripts/lib/gate-policy";
import { branchMatches, gateBranch } from "../../scripts/lib/gate-branch";
import { expiredWaivers, waiverFor } from "../../scripts/lib/gate-waivers";
import { githubAnnotations, toSarif } from "../../scripts/lib/sarif";

const ROOT = path.resolve(__dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, ""));
const CLI = path.join(ROOT, "bin", "specgate.js");

/** The CLI, with no CI variables of the machine running the suite. */
function run(cwd: string, args: string[], env: Record<string, string> = {}) {
  const base: Record<string, string | undefined> = { ...process.env, NO_COLOR: "1" };
  for (const k of ["GITHUB_ACTIONS", "GITHUB_BASE_REF", "GITHUB_REF_NAME", "CI"]) delete base[k];
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...base, SPECGATE_TODAY: "2026-12-10", ...env },
  });
}
function git(cwd: string, ...args: string[]) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}

/**
 * A Node project with REQ-002 Implemented and no test that names it: a
 * `strict_tdd_1` finding, the only one, under `validate --strict`.
 */
function project(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-waivers-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ name: "shop", version: "1.0.0", scripts: { test: "node --test" } })
  );
  git(dir, "init", "-q", "-b", "feat/local");
  const init = run(dir, ["init", "--no-agents", "--no-ci", "--yes"]);
  assert.equal(init.status, 0, init.stdout + init.stderr);
  fs.rmSync(path.join(dir, ".specgate", "gate.yaml"), { force: true });
  assert.equal(run(dir, ["new", "A customer can cancel an order before it ships"]).status, 0);
  const feature = fs
    .readdirSync(path.join(dir, "features"))
    .find((f) => f.startsWith("a-customer-can-cancel"))!;
  fs.writeFileSync(
    path.join(dir, "features", feature),
    [
      "Feature: A customer can cancel an order before it ships",
      "",
      "  @REQ-002 @SCN-002",
      "  Scenario: Ana cancels an order that has not shipped",
      '    Given Ana has order 1001 with status "paid"',
      "    When Ana cancels order 1001",
      '    Then order 1001 has status "cancelled"',
      "",
    ].join("\n")
  );
  const spec = path.join(dir, "spec.md");
  fs.writeFileSync(
    spec,
    fs
      .readFileSync(spec, "utf8")
      .replace(
        "The system MUST satisfy: A customer can cancel an order before it ships.",
        'The system SHALL let a customer cancel an order whose status is not "shipped".'
      )
      .replace(/\n> Written by Specgate[^\n]*\n/g, "\n")
  );
  assert.equal(run(dir, ["apply", "REQ-002", "--no-check"]).status, 0);
  assert.equal(run(dir, ["matrix"]).status, 0);
  return dir;
}
const policy = (dir: string, text: string) => {
  fs.mkdirSync(path.join(dir, ".specgate"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".specgate", "gate.yaml"), text);
};
type Finding = { code: string; severity: string; message: string; target?: string };
const findingsOf = (stdout: string): Finding[] => {
  const doc = JSON.parse(stdout.slice(stdout.indexOf("{")));
  return [
    ...((doc.status as Finding[]) || []),
    ...((doc.stages as Array<{ findings: Finding[] }> | undefined) || []).flatMap(
      (s) => s.findings || []
    ),
  ];
};

const BRANCHES = [
  "preset: strict",
  "rules:",
  "  tdd: warning",
  "branches:",
  "  main:",
  "    preset: strict",
  '  "release/*":',
  "    preset: strict",
  "",
].join("\n");

const WAIVER = [
  "preset: strict",
  "waivers:",
  "  - rule: tdd",
  "    requirement: REQ-002",
  "    reason: legacy import",
  "    owner: ana",
  "    expires: 2027-01-31",
  "",
].join("\n");

// ── REQ-890 ───────────────────────────────────────────────────────────────────

test("REQ-890: a pattern's * stays in one segment, ** crosses them", () => {
  assert.ok(branchMatches("main", "main"));
  assert.ok(!branchMatches("main", "main2"));
  assert.ok(branchMatches("release/*", "release/1.10"));
  assert.ok(!branchMatches("release/*", "release/1.10/hotfix"));
  assert.ok(branchMatches("release/**", "release/1.10/hotfix"));
  assert.ok(!branchMatches("release/*", "prerelease/1.10"));
  assert.ok(branchMatches("feat.x", "feat.x"));
  assert.ok(!branchMatches("feat.x", "featyx"));
});

test("REQ-890: a pull request's base branch wins over the run's, which wins over git", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-branch-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, "init", "-q", "-b", "release/2.0");
  assert.deepEqual(gateBranch(dir, { GITHUB_BASE_REF: "main", GITHUB_REF_NAME: "7/merge" }), {
    name: "main",
    from: "GITHUB_BASE_REF",
  });
  assert.deepEqual(gateBranch(dir, { GITHUB_BASE_REF: "", GITHUB_REF_NAME: "develop" }), {
    name: "develop",
    from: "GITHUB_REF_NAME",
  });
  assert.deepEqual(gateBranch(dir, {}), { name: "release/2.0", from: "git" });
  const none = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-nogit-"));
  t.after(() => fs.rmSync(none, { recursive: true, force: true }));
  assert.equal(gateBranch(none, {}), null);
});

test("REQ-890: the first matching entry applies; a preset starts over, no preset adds to the file's rules", () => {
  const text = [
    "preset: minimal",
    "rules:",
    "  links: off",
    "enforce_from: 2026-01-01",
    "branches:",
    "  main:",
    "    preset: strict",
    "  release/**:",
    "    rules:",
    "      tdd: warning",
    "    enforce_from: 2099-01-01",
    "  release/1.0:",
    "    preset: strict",
    "",
  ].join("\n");
  const main = parseGatePolicy(text, () => ({ name: "main", from: "git" }));
  assert.deepEqual(main.problems, []);
  assert.equal(main.preset, "strict");
  assert.equal(main.rules.links, "error");
  assert.equal(main.rules.coverage, "error");
  assert.equal(main.enforceFrom, "2026-01-01");
  assert.deepEqual(main.branch, { name: "main", from: "git", pattern: "main" });
  const rel = parseGatePolicy(text, () => ({ name: "release/1.0", from: "GITHUB_REF_NAME" }));
  assert.equal(rel.branch?.pattern, "release/**");
  assert.equal(rel.preset, "minimal");
  assert.equal(rel.rules.links, "off");
  assert.equal(rel.rules.tdd, "warning");
  assert.equal(rel.enforceFrom, "2099-01-01");
  const feat = parseGatePolicy(text, () => ({ name: "feat/x", from: "git" }));
  assert.equal(feat.branch?.pattern, undefined);
  assert.equal(feat.rules.links, "off");
  assert.match(describePolicy(feat, "2026-12-10"), /branch feat\/x, no entry of branches: matches/);
  assert.match(describePolicy(main, "2026-12-10"), /branch main → main/);
  // AC-9: a file with no branches: is described as before, and git is never asked.
  let asked = false;
  const plain = parseGatePolicy("preset: standard\n", () => {
    asked = true;
    return null;
  });
  assert.equal(asked, false);
  assert.equal(
    describePolicy(plain, "2026-12-10"),
    ".specgate/gate.yaml (standard): coverage warning, use_cases warning, scope warning, controls weakened"
  );
});

test("REQ-890 SCN-890a: a pull request into main is judged by main's policy", (t) => {
  const dir = project(t);
  policy(dir, BRANCHES);
  const r = run(dir, ["validate", ".", "--strict"], {
    GITHUB_BASE_REF: "main",
    GITHUB_REF_NAME: "7/merge",
  });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /strict_tdd_1|TDD-1/);
  assert.match(r.stdout + r.stderr, /branch main → main/);
  // check says it on its Policy line.
  const c = run(dir, ["check"], { GITHUB_BASE_REF: "main", GITHUB_REF_NAME: "7/merge" });
  assert.equal(c.status, 1);
  assert.match(c.stdout, /Policy\s+\.specgate\/gate\.yaml \(strict, branch main → main\)/);
});

test("REQ-890 SCN-890b: a feature branch keeps the file's policy", (t) => {
  const dir = project(t);
  policy(dir, BRANCHES);
  const feat = run(dir, ["validate", ".", "--strict", "--json"], {
    GITHUB_REF_NAME: "feat/cancel",
  });
  assert.equal(feat.status, 0, feat.stdout + feat.stderr);
  const found = findingsOf(feat.stdout);
  assert.ok(found.some((f) => f.code === "strict_tdd_1" && f.severity === "warning"));
  const note = found.find((f) => f.code === "gate_policy_branch");
  assert.ok(note, JSON.stringify(found));
  assert.match(note!.message, /feat\/cancel, no entry of branches: matches/);
  const rel = run(dir, ["validate", ".", "--strict"], { GITHUB_REF_NAME: "release/1.10" });
  assert.equal(rel.status, 1, rel.stdout + rel.stderr);
  assert.match(rel.stdout + rel.stderr, /branch release\/1\.10 → release\/\*/);
  // Without CI variables, git's branch: feat/local matches nothing.
  const local = run(dir, ["validate", ".", "--strict"]);
  assert.equal(local.status, 0, local.stdout + local.stderr);
  assert.match(local.stdout, /branch feat\/local, no entry/);
});

test("REQ-890 SCN-890c: a branch entry that cannot be read", (t) => {
  const dir = project(t);
  policy(
    dir,
    ["preset: standard", "branches:", "  main:", "    preset: lax", "    speed: fast", ""].join(
      "\n"
    )
  );
  const r = run(dir, ["validate", ".", "--strict"], { GITHUB_REF_NAME: "feat/x" });
  assert.equal(r.status, 1);
  const out = r.stdout + r.stderr;
  assert.match(out, /gate_policy_invalid|cannot be read/);
  for (const word of ["branches.main", "lax", "speed"]) assert.ok(out.includes(word), word);
  // A flow mapping is not read: the fix is the block form.
  const flow = parseGatePolicy("branches:\n  main: { preset: strict }\n", () => null);
  assert.ok(flow.problems.some((p) => /branches\.main/.test(p.message) && /indented/.test(p.fix)));
});

test("REQ-890: no branches: and no CI — the policy as before, no note", (t) => {
  const dir = project(t);
  policy(dir, "preset: strict\nrules:\n  tdd: warning\n");
  const r = run(dir, ["validate", ".", "--strict", "--json"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!findingsOf(r.stdout).some((f) => f.code === "gate_policy_branch"));
  assert.equal(readGatePolicy(dir).branch, undefined);
});

// ── REQ-891 ───────────────────────────────────────────────────────────────────

test("REQ-891: a waiver matches by rule or code, requirement or file glob", () => {
  const p = parseGatePolicy(
    [
      "waivers:",
      "  - code: link_missing",
      "    file: src/legacy/**",
      "    reason: moved next quarter",
      "    owner: bob",
      "    expires: 2027-03-31",
      "  - rule: tdd",
      "    requirement: REQ-002",
      "    reason: legacy import",
      "    owner: ana",
      "    expires: 2026-12-31",
      "",
    ].join("\n")
  );
  assert.deepEqual(p.problems, []);
  const ws = p.waivers ?? [];
  assert.equal(ws.length, 2);
  const f = (code: string, extra: Record<string, string> = {}) => ({
    severity: "error" as const,
    code,
    message: "x",
    ...extra,
  });
  assert.equal(waiverFor(ws, "links", f("link_missing", { file: "src/legacy/a/b.ts" })), ws[0]);
  assert.equal(waiverFor(ws, "links", f("link_missing", { file: "src/new.ts" })), undefined);
  assert.equal(waiverFor(ws, "tdd", f("strict_tdd_1", { target: "REQ-002" })), ws[1]);
  assert.equal(
    waiverFor(ws, "tdd", { ...f("strict_tdd_1"), message: "[TDD-1] REQ-002 is Implemented" }),
    ws[1]
  );
  assert.equal(waiverFor(ws, "tdd", f("strict_tdd_1", { target: "REQ-0021" })), undefined);
  assert.equal(waiverFor(ws, "scenarios", f("strict_tdd_1", { target: "REQ-002" })), undefined);
  // The expiry is the last day it holds.
  assert.deepEqual(expiredWaivers(ws, "2026-12-31"), []);
  assert.deepEqual(expiredWaivers(ws, "2027-01-01"), [ws[1]]);
});

test("REQ-891 SCN-891a: a waived finding does not fail the gate", (t) => {
  const dir = project(t);
  policy(dir, WAIVER);
  const r = run(dir, ["validate", ".", "--strict", "--json"], { SPECGATE_TODAY: "2026-12-10" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const found = findingsOf(r.stdout);
  const w = found.find((f) => f.code === "gate_finding_waived");
  assert.ok(w, JSON.stringify(found));
  assert.equal(w!.severity, "warning");
  for (const word of ["REQ-002", "legacy import", "ana", "2027-01-31"]) {
    assert.ok(w!.message.includes(word), `${word} in ${w!.message}`);
  }
  assert.ok(!found.some((f) => f.code === "strict_tdd_1"));
  // The person's run says it too; and check carries it in the validate stage.
  const human = run(dir, ["validate", ".", "--strict"]);
  assert.equal(human.status, 0);
  assert.match(human.stdout, /waived/);
  const c = run(dir, ["check", "--json"]);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.ok(findingsOf(c.stdout).some((f) => f.code === "gate_finding_waived"));
});

test("REQ-891 SCN-891b: an expired waiver fails the gate", (t) => {
  const dir = project(t);
  policy(dir, WAIVER);
  // On its date it still holds.
  assert.equal(run(dir, ["validate", ".", "--strict"], { SPECGATE_TODAY: "2027-01-31" }).status, 0);
  const r = run(dir, ["validate", ".", "--strict", "--json"], { SPECGATE_TODAY: "2027-02-01" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const e = findingsOf(r.stdout).find((f) => f.code === "gate_waiver_expired");
  assert.ok(e, r.stdout);
  assert.equal(e!.severity, "error");
  for (const word of ["tdd", "REQ-002", "ana", "2027-01-31"]) {
    assert.ok(e!.message.includes(word), `${word} in ${e!.message}`);
  }
});

test("REQ-891 SCN-891c: a waiver with no owner", (t) => {
  const dir = project(t);
  policy(dir, WAIVER.replace("    owner: ana\n", ""));
  const r = run(dir, ["validate", ".", "--strict"]);
  assert.equal(r.status, 1);
  const out = r.stdout + r.stderr;
  assert.match(out, /gate_policy_invalid|cannot be read/);
  assert.match(out, /waivers\[1\]/);
  assert.match(out, /owner/);
});

test("REQ-891: every way a waiver cannot be read is a problem", () => {
  const p = parseGatePolicy(
    [
      "waivers:",
      "  - rule: ids",
      "    requirement: REQ-1",
      "    reason: r",
      "    owner: o",
      "    expires: soon",
      "    color: red",
      "  - reason: r",
      "    owner: o",
      "    expires: 2027-01-01",
      "",
    ].join("\n")
  );
  const all = p.problems.map((x) => x.message).join("\n");
  assert.match(all, /waivers\[1\].*ids/);
  assert.match(all, /waivers\[1\].*soon/);
  assert.match(all, /waivers\[1\].*color/);
  assert.match(all, /waivers\[2\].*rule.*code/);
  assert.match(all, /waivers\[2\].*requirement.*file/);
  assert.ok(parseGatePolicy("waivers: none\n").problems.some((x) => /list/.test(x.message)));
});

// ── REQ-892 ───────────────────────────────────────────────────────────────────

/** The parts of SARIF 2.1.0 that GitHub code scanning reads, checked by hand. */
function assertSarif(doc: Record<string, unknown>) {
  assert.equal(doc.version, "2.1.0");
  assert.match(String(doc.$schema), /sarif-2\.1\.0/);
  const runs = doc.runs as Array<Record<string, any>>;
  assert.ok(Array.isArray(runs) && runs.length === 1);
  const driver = runs[0].tool.driver;
  assert.equal(driver.name, "specgate");
  assert.equal(typeof driver.version, "string");
  const ruleIds = (driver.rules as Array<{ id: string; shortDescription: { text: string } }>).map(
    (r) => r.id
  );
  assert.equal(new Set(ruleIds).size, ruleIds.length);
  for (const r of runs[0].results as Array<Record<string, any>>) {
    assert.equal(typeof r.ruleId, "string");
    assert.equal(ruleIds[r.ruleIndex], r.ruleId);
    assert.ok(["error", "warning", "note"].includes(r.level), r.level);
    assert.ok(typeof r.message.text === "string" && r.message.text.length > 0);
    assert.ok(Array.isArray(r.locations) && r.locations.length >= 1);
    const loc = r.locations[0].physicalLocation;
    assert.equal(typeof loc.artifactLocation.uri, "string");
    assert.ok(!path.isAbsolute(loc.artifactLocation.uri), loc.artifactLocation.uri);
    assert.ok(!loc.artifactLocation.uri.includes("\\"));
    if (loc.region) assert.ok(Number.isInteger(loc.region.startLine) && loc.region.startLine >= 1);
  }
  return runs[0].results as Array<Record<string, any>>;
}

test("REQ-892: SARIF levels, locations and suppressions from findings", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-sarif-"));
  try {
    fs.mkdirSync(path.join(dir, "docs", "specs", "capabilities", "orders"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "docs", "specs", "capabilities", "orders", "spec.md"),
      "# Orders\n\n### Requirement: REQ-007 — Cancel\n\nThe system SHALL.\n"
    );
    const doc = toSarif(
      [
        {
          severity: "error",
          code: "a_b",
          message: "one",
          file: path.join(dir, "src", "x.ts"),
          line: 4,
        },
        { severity: "warning", code: "a_b", message: "two", target: "REQ-007" },
        { severity: "info", code: "c", message: "three" },
        {
          severity: "warning",
          code: "gate_finding_waived",
          message: "strict_tdd_1 on REQ-007 waived until 2027-01-31 by ana: legacy",
          target: "REQ-007",
        },
      ],
      { projectDir: dir, version: "9.9.9" }
    );
    const results = assertSarif(doc as unknown as Record<string, unknown>);
    assert.equal(results.length, 4);
    assert.deepEqual(results[0].locations[0].physicalLocation, {
      artifactLocation: { uri: "src/x.ts" },
      region: { startLine: 4 },
    });
    assert.deepEqual(results[1].locations[0].physicalLocation, {
      artifactLocation: { uri: "docs/specs/capabilities/orders/spec.md" },
      region: { startLine: 3 },
    });
    assert.equal(results[2].level, "note");
    assert.equal(
      results[2].locations[0].physicalLocation.artifactLocation.uri,
      ".specgate/gate.yaml"
    );
    assert.equal(results[3].suppressions[0].kind, "external");
    assert.match(results[3].suppressions[0].justification, /legacy/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("REQ-892: annotations are escaped as GitHub reads them; info is not annotated", () => {
  const lines = githubAnnotations(
    [
      { severity: "error", code: "x", message: "50% done\nnext", file: "a,b:c.ts", line: 2 },
      { severity: "warning", code: "y", message: "w" },
      { severity: "info", code: "z", message: "i" },
      { severity: "warning", code: "gate_finding_waived", message: "waived" },
    ],
    "/p"
  );
  assert.deepEqual(lines, [
    "::error file=a%2Cb%3Ac.ts,line=2,title=x::50%25 done%0Anext",
    "::warning title=y::w",
  ]);
});

test("REQ-892 SCN-892a: a failed gate written as SARIF", (t) => {
  const dir = project(t);
  const r = run(dir, ["check", "--sarif", "gate.sarif"]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const doc = JSON.parse(fs.readFileSync(path.join(dir, "gate.sarif"), "utf8"));
  const results = assertSarif(doc);
  const tdd = results.find((x) => x.ruleId === "strict_tdd_1");
  assert.ok(tdd, JSON.stringify(results.map((x) => x.ruleId)));
  assert.equal(tdd!.level, "error");
  // --sarif with no file is a usage error.
  assert.equal(run(dir, ["check", "--sarif"]).status, 2);
});

test("REQ-892 SCN-892b: annotations in GitHub Actions", (t) => {
  const dir = project(t);
  const r = run(dir, ["check", "--ci"], { GITHUB_ACTIONS: "true" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^::error .*title=strict_tdd_1::/m);
  // Not outside GitHub Actions, and never into --json.
  assert.doesNotMatch(run(dir, ["check", "--ci"]).stdout, /^::error/m);
  const j = run(dir, ["check", "--ci", "--json"], { GITHUB_ACTIONS: "true" });
  assert.doesNotMatch(j.stdout, /^::error/m);
});

test("REQ-892 SCN-892c: a waived finding is suppressed in SARIF", (t) => {
  const dir = project(t);
  policy(dir, WAIVER);
  const r = run(dir, ["check", "--sarif", "gate.sarif"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const results = assertSarif(JSON.parse(fs.readFileSync(path.join(dir, "gate.sarif"), "utf8")));
  const waived = results.find((x) => x.ruleId === "gate_finding_waived");
  assert.ok(waived, JSON.stringify(results.map((x) => x.ruleId)));
  assert.match(waived!.suppressions[0].justification, /legacy import/);
});

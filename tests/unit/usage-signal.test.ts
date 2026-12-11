"use strict";

/**
 * `usage_signal:` in the gate policy (change `usage-signal`, issue #572,
 * REQ-885 … REQ-889): each delivered scenario ships with a usage event named
 * after it, found in the code by its id.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
import type { TestContext } from "node:test";
import { cli, runCli } from "../helpers/cli";
const { parseGatePolicy, gatePolicyTemplate } = require("../../scripts/lib/gate-policy");
const { usageCalls, judgeUsageSignals } = require("../../packages/core/src/domain/UsageSignal");

interface Diag {
  severity: string;
  code: string;
  message: string;
  target?: string;
  file?: string;
  line?: number;
  fix?: string;
}

const POLICY = (required = "true", extra = "") =>
  `preset: strict\n${extra}usage_signal:\n  required: ${required}\n  calls: ["analytics.track("]\n  paths: ["src/**"]\n`;

const FEATURE = (tags = "", description = "") =>
  [
    "Feature: Checkout",
    "",
    `  @REQ-001 @SCN-001a${tags}`,
    "  Scenario: A person pays",
    ...(description ? [`    ${description}`, ""] : []),
    "    Given a cart with one item",
    "    When the person pays",
    "    Then the checkout is recorded",
    "",
    "  @REQ-001 @SCN-001b",
    "  Scenario: A person pays twice",
    "    Given a paid cart",
    "    When the person pays again",
    "    Then nothing new is recorded",
    "",
  ].join("\n");

/**
 * A derived project: REQ-001 delivered with SCN-001a and SCN-001b, a test
 * naming both, and the files given. The matrix is regenerated from them.
 */
function project(
  t: TestContext,
  files: Record<string, string>,
  opts: { policy?: string | null; feature?: string } = {}
) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-usage-signal-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (rel: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  write(
    "spec.md",
    "# Spec\n\n## REQ-001 — Checkout\n\nThe system SHALL record a checkout when a person pays.\n\n<!-- specgate:trace status=Implemented -->\n"
  );
  write("AGENTS.md", "# Agents\n");
  write("README.md", "# App\n");
  write("docs/specs/adr/README.md", "# ADRs\n");
  write(
    "docs/specs/traceability.md",
    "<!-- specgate:derived — generated from spec.md, features/ and tests. Do not edit by hand: run `specgate matrix`. -->\n"
  );
  write("features/checkout.feature", opts.feature ?? FEATURE());
  write("tests/checkout.test.js", 'test("SCN-001a SCN-001b checkout", () => {});\n');
  if (opts.policy !== null) write(".specgate/gate.yaml", opts.policy ?? POLICY());
  for (const [rel, text] of Object.entries(files)) write(rel, text);
  assert.equal(runCli(["matrix"], { cwd: dir }).status, 0);
  return dir;
}

function validate(dir: string) {
  const r = cli("validate", dir, "--strict", "--json");
  const doc = JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
  const status: Diag[] = doc.status || [];
  const of = (code: string, target?: string) =>
    status.filter((d) => d.code === code && (!target || d.target === target));
  return { r, doc, status, of };
}

// ── REQ-885 ─────────────────────────────────────────────────────────────

test("REQ-885 SCN-885a: with no usage_signal the gate checks none, under preset strict", (t: TestContext) => {
  const dir = project(
    t,
    { "src/checkout.js": "export const pay = () => 1;\n" },
    {
      policy: "preset: strict\n",
    }
  );
  const { r, status } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(
    status.filter((d) => d.code.startsWith("usage_signal")),
    []
  );
  assert.equal(parseGatePolicy("preset: strict\n").usageSignal, undefined);
});

test("REQ-885 SCN-885b: a value the policy does not know is a problem with its fix", () => {
  const ok = parseGatePolicy(POLICY("warn"));
  assert.deepEqual(ok.problems, []);
  assert.deepEqual(ok.usageSignal, {
    required: "warn",
    calls: ["analytics.track("],
    paths: ["src/**"],
  });
  assert.equal(parseGatePolicy(POLICY("true")).usageSignal.required, "true");

  const bad = parseGatePolicy(
    "preset: standard\nusage_signal:\n  required: maybe\n  paths: [src/**]\n"
  );
  const messages = bad.problems.map((p: { message: string }) => p.message);
  assert.ok(
    messages.includes("usage_signal.required `maybe` is not true or warn"),
    messages.join("\n")
  );
  assert.ok(messages.includes("usage_signal.calls is not a list of calls"), messages.join("\n"));
  for (const p of bad.problems) assert.ok(p.fix, `${p.message} has a fix`);
  assert.equal(bad.usageSignal, undefined, "a policy that cannot be read checks nothing");

  const unknown = parseGatePolicy(
    'usage_signal:\n  required: true\n  calls: ["t("]\n  paths: ["src/**"]\n  sdk: posthog\n'
  );
  assert.match(unknown.problems[0].message, /`sdk` is not a key of usage_signal/);
  const notMap = parseGatePolicy("usage_signal: true\n");
  assert.match(notMap.problems[0].message, /usage_signal is not a mapping/);

  assert.match(gatePolicyTemplate(), /^# usage_signal:/m);
  assert.match(gatePolicyTemplate(), /^# {3}calls: \[/m);
  assert.deepEqual(parseGatePolicy(gatePolicyTemplate()).problems, [], "the template reads");
});

test("REQ-885: a gate.yaml with a bad usage_signal fails validate with gate_policy_invalid", (t: TestContext) => {
  const dir = project(t, {}, { policy: "preset: strict\nusage_signal:\n  required: always\n" });
  const { r, of } = validate(dir);
  assert.equal(r.status, 1);
  assert.equal(of("gate_policy_invalid").length, 1, r.stdout);
});

// ── REQ-886 ─────────────────────────────────────────────────────────────

test("REQ-886 SCN-886a: a delivered scenario's own call is its signal, with file and line", (t: TestContext) => {
  const dir = project(t, {
    "src/checkout.js":
      'export function pay(plan) {\n  // pays\n  analytics.track("SCN-001a", { plan });\n  analytics.track("SCN-001b");\n}\n',
  });
  const { r, of } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const [found] = of("usage_signal_found", "SCN-001a");
  assert.ok(found, r.stdout);
  assert.equal(found.severity, "info");
  assert.equal(found.file, "src/checkout.js");
  assert.equal(found.line, 3);
  assert.equal(of("usage_signal_found", "SCN-001b")[0].line, 4);
  assert.equal(of("usage_signal_missing").length, 0);
});

test("REQ-886 SCN-886b: a call in a test file does not count", (t: TestContext) => {
  const dir = project(t, {
    "src/checkout.js": "export const pay = () => 1;\n",
    "src/checkout.test.js": 'analytics.track("SCN-001a");\nanalytics.track("SCN-001b");\n',
  });
  const { r, of } = validate(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.equal(of("usage_signal_missing", "SCN-001a").length, 1, r.stdout);
  assert.equal(of("usage_signal_found").length, 0);
});

test("REQ-886: a file outside paths does not count", (t: TestContext) => {
  const dir = project(t, {
    "lib/checkout.js": 'analytics.track("SCN-001a");\nanalytics.track("SCN-001b");\n',
  });
  const { of } = validate(dir);
  assert.equal(of("usage_signal_missing").length, 2);
});

test("REQ-886 SCN-886c: the requirement's id covers its scenarios, and says it is shared", (t: TestContext) => {
  const dir = project(t, {
    "src/checkout.js":
      'export function pay() {\n  const x = 1;\n\n  // the event\n  analytics.track("checkout", { req: "REQ-001" });\n}\n',
  });
  const { r, of } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const scn of ["SCN-001a", "SCN-001b"]) {
    const [shared] = of("usage_signal_shared", scn);
    assert.ok(shared, `${scn}: ${r.stdout}`);
    assert.equal(shared.file, "src/checkout.js");
    assert.equal(shared.line, 5);
    assert.match(shared.message, /shares REQ-001's signal/);
  }
});

test("REQ-886: a scenario's own call wins over its requirement's", () => {
  const out = judgeUsageSignals(
    [
      { requirement: "REQ-001", scenario: "SCN-001a" },
      { requirement: "REQ-001", scenario: "SCN-001b" },
    ],
    [{ path: "src/a.js", source: 'track("REQ-001");\ntrack("SCN-001b");\n' }],
    { required: "true", calls: ["track("], paths: ["src/**"] }
  );
  const by = (s: string) => out.outcomes.find((o: { scenario: string }) => o.scenario === s);
  assert.equal(by("SCN-001a").state, "shared");
  assert.equal(by("SCN-001b").state, "found");
  assert.equal(by("SCN-001b").line, 2);
});

// ── REQ-887 ─────────────────────────────────────────────────────────────

test("REQ-887 SCN-887a: a call split across lines, with ?., is found at its first line", () => {
  const source = [
    "import { posthog } from './posthog';",
    "",
    "export async function save() {",
    "  posthog?.capture(",
    '    "note_saved",',
    '    { scenario: "SCN-001a" },',
    "  );",
    "}",
  ].join("\n");
  const calls = usageCalls({ path: "src/save.ts", source }, ["posthog.capture("]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].line, 4);
  assert.match(calls[0].args, /SCN-001a/);
  const out = judgeUsageSignals(
    [{ requirement: "REQ-001", scenario: "SCN-001a" }],
    [{ path: "src/save.ts", source }],
    { required: "true", calls: ["posthog.capture("], paths: ["src/**"] }
  );
  assert.equal(out.outcomes[0].state, "found");
  assert.equal(out.outcomes[0].file, "src/save.ts");
  assert.equal(out.outcomes[0].line, 4);
});

test("REQ-887: a call's receiver split from its method by a line break still matches", () => {
  const source = 'analytics\n  .track(\n    "SCN-001a"\n  );\n';
  assert.equal(usageCalls({ path: "src/a.js", source }, ["analytics.track("])[0].line, 1);
  assert.equal(
    usageCalls({ path: "src/a.js", source: 'myanalytics.track("SCN-001a")' }, ["analytics.track("])
      .length,
    0
  );
});

test("REQ-887 SCN-887b: a call in a comment or a string does not count", () => {
  const source = [
    '// analytics.track("SCN-001a")',
    "const doc = 'analytics.track(\"SCN-001a\")';",
    '/* analytics.track("SCN-001a") */',
  ].join("\n");
  assert.deepEqual(usageCalls({ path: "src/a.js", source }, ["analytics.track("]), []);
  const out = judgeUsageSignals(
    [{ requirement: "REQ-001", scenario: "SCN-001a" }],
    [{ path: "src/a.js", source }],
    { required: "true", calls: ["analytics.track("], paths: ["src/**"] }
  );
  assert.equal(out.outcomes[0].state, "missing");
  const py = usageCalls(
    {
      path: "src/a.py",
      source: '# analytics.track("SCN-001a")\nanalytics.track(\n  "SCN-001b"  # SCN-001c\n)\n',
    },
    ["analytics.track("]
  );
  assert.equal(py.length, 1);
  assert.match(py[0].args, /SCN-001b/);
  assert.doesNotMatch(py[0].args, /SCN-001c/, "a comment in the arguments names nothing");
});

test("REQ-887: a parenthesis inside a string argument does not close the call", () => {
  const source = 'track("a)b", {\n  s: "SCN-001a" });\nother("SCN-001b");\n';
  const [call] = usageCalls({ path: "src/a.ts", source }, ["track("]);
  assert.match(call.args, /SCN-001a/);
  assert.doesNotMatch(call.args, /SCN-001b/);
});

// ── REQ-888 ─────────────────────────────────────────────────────────────

test("REQ-888 SCN-888a: required: true — a scenario with no signal fails, naming calls and paths", (t: TestContext) => {
  const dir = project(t, { "src/checkout.js": 'analytics.track("SCN-001b");\n' });
  const { r, of } = validate(dir);
  assert.equal(r.status, 1, r.stdout);
  const [missing] = of("usage_signal_missing", "SCN-001a");
  assert.ok(missing, r.stdout);
  assert.equal(missing.severity, "error");
  assert.match(missing.message, /SCN-001a/);
  assert.match(missing.message, /REQ-001/);
  assert.match(missing.message, /analytics\.track\(/);
  assert.match(missing.message, /src\/\*\*/);
  assert.match(missing.fix!, /SCN-001a/);
  assert.equal(of("usage_signal_missing", "SCN-001b").length, 0);
});

test("REQ-888 SCN-888b: required: warn — reported, the gate passes, the summary counts", (t: TestContext) => {
  const dir = project(
    t,
    { "src/checkout.js": 'analytics.track("SCN-001b");\n' },
    {
      policy: POLICY("warn"),
    }
  );
  const { r, of } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const [missing] = of("usage_signal_missing", "SCN-001a");
  assert.equal(missing.severity, "warning");
  const [summary] = of("usage_signal_summary");
  assert.ok(summary, r.stdout);
  assert.match(summary.message, /1 found, 0 shared, 0 exempt, 1 missing/);
});

test("REQ-888: before enforce_from, required: true only warns", (t: TestContext) => {
  const dir = project(
    t,
    { "src/checkout.js": "export {};\n" },
    {
      policy: POLICY("true", "enforce_from: 2999-01-01\n"),
    }
  );
  const { r, of } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(of("usage_signal_missing")[0].severity, "warning");
});

test("REQ-888: the person reading the text sees what is missing and the summary", (t: TestContext) => {
  const dir = project(
    t,
    { "src/checkout.js": 'analytics.track("SCN-001b");\n' },
    {
      policy: POLICY("warn"),
    }
  );
  const r = cli("validate", dir, "--strict");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = r.stdout + r.stderr;
  assert.match(out, /SCN-001a/);
  assert.match(out, /usage signal/i);
});

// ── REQ-889 ─────────────────────────────────────────────────────────────

test("REQ-889 SCN-889a: @no-usage-signal exempts the scenario, listed with its reason", (t: TestContext) => {
  const dir = project(
    t,
    { "src/checkout.js": 'analytics.track("SCN-001b");\n' },
    {
      feature: FEATURE(" @no-usage-signal", "An internal rule: nothing a person does."),
    }
  );
  const { r, of } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const [exempt] = of("usage_signal_exempt", "SCN-001a");
  assert.ok(exempt, r.stdout);
  assert.match(exempt.message, /An internal rule: nothing a person does\./);
  assert.equal(exempt.file, "features/checkout.feature");
  assert.equal(of("usage_signal_missing").length, 0);
  assert.equal(of("usage_signal_exempt_no_reason").length, 0);
});

test("REQ-889 SCN-889b: exempt with no reason is a warning", (t: TestContext) => {
  const dir = project(
    t,
    { "src/checkout.js": 'analytics.track("SCN-001b");\n' },
    {
      feature: FEATURE(" @no-usage-signal"),
    }
  );
  const { r, of } = validate(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const [none] = of("usage_signal_exempt_no_reason", "SCN-001a");
  assert.ok(none, r.stdout);
  assert.equal(none.severity, "warning");
});

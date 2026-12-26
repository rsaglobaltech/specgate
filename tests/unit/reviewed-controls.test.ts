/**
 * reviewed-controls REQ-754, REQ-983 … REQ-985: a branch does not change what
 * a delivered requirement says, nor what judges it, without an approved change.
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { git, newProject, removeProject, write } from "../helpers/project";
import { runCli } from "../helpers/cli";
const HEAD = 'const test = require("node:test");\nconst assert = require("node:assert");\n';
const FEATURE = "features/orders/cancel.feature";
const GUARD = ".specgate/config.json";
const POLICY = ".specgate/gate.yaml";

const read = (dir: string, rel: string) => fs.readFileSync(path.join(dir, rel), "utf8");
const edit = (dir: string, rel: string, from: string | RegExp, to: string) => {
  const was = read(dir, rel);
  const is = was.replace(from, to);
  assert.notEqual(is, was, `${rel} has no ${from}`);
  write(dir, rel, is);
};
const commit = (dir: string, message: string) => {
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", message);
};

const SENTENCE = "The system SHALL let a customer cancel an order that was not sent yet.";
let seed = "";
test.after(() => seed && removeProject(seed));

/** main with REQ-031 delivered and REQ-040 in Draft; copied for each case. */
function project(policy = "preset: standard\n", more: Record<string, string> = {}): string {
  if (!seed) {
    seed = newProject("sg-reviewed-");
    fs.rmSync(path.join(seed, "features", "core"), { recursive: true });
    fs.rmSync(path.join(seed, POLICY));
    fs.writeFileSync(
      path.join(seed, "spec.md"),
      `# Spec\n\n## REQ-031 — Cancel an order\n\n${SENTENCE}\n\n<!-- specgate:trace status=Implemented feature=${FEATURE} test=test/a.test.js code=src/cancel.js -->\n\n## REQ-040 — Export orders\n\nThe system SHALL export the orders of a month.\n\n<!-- specgate:trace status=Draft -->\n`
    );
    write(
      seed,
      FEATURE,
      "Feature: Cancel an order\n\n  @REQ-031 @SCN-031a\n  Scenario: Cancelling an order not sent yet\n    Given an order of two items paid by the customer\n    When the customer cancels the order\n    Then the customer reads that the order is cancelled\n"
    );
    write(seed, "src/cancel.js", "// REQ-031\nexports.cancel = () => true;\n");
    write(
      seed,
      "test/a.test.js",
      `${HEAD}test("REQ-031 SCN-031a cancels", () => assert.ok(true));\n`
    );
    write(
      seed,
      "package.json",
      `${JSON.stringify({ name: "shop", version: "1.0.0", scripts: { test: "node --test" } }, null, 2)}\n`
    );
    write(seed, "harness.config.yaml", 'harness_version: 1\ntest_cmd: "npm test"\n');
    assert.equal(runCli(["matrix", "--project-dir", seed]).status, 0);
  }
  // In a folder of its own: removeProject removes the parent.
  const own = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sg-reviewed-")));
  const dir = path.join(own, "shop");
  fs.cpSync(seed, dir, { recursive: true });
  if (policy) write(dir, POLICY, policy);
  for (const [rel, text] of Object.entries(more)) write(dir, rel, text);
  git(dir, "init", "-q", "-b", "main");
  commit(dir, "main");
  git(dir, "checkout", "-qb", "work");
  return dir;
}

interface Found {
  code: string;
  severity: string;
  message: string;
}
/** What the gate says of the branch, by the command a CI runs. */
function check(dir: string): { exit: number | null; found: Found[]; out: string } {
  commit(dir, "work");
  const r = runCli(["check", dir, "--base", "main", "--json"]);
  const doc = JSON.parse(r.stdout);
  const all: Found[] = (doc.stages || []).flatMap((s: { findings: Found[] }) => s.findings);
  assert.doesNotMatch(r.stdout, /ids_not_compared/);
  return { exit: r.status, found: all.filter((f) => /_on_branch$/.test(f.code)), out: r.stdout };
}

function fails(dir: string, code: string, ...said: RegExp[]): void {
  const r = check(dir);
  assert.notEqual(r.exit, 0, r.out);
  const errors = r.found.filter((f) => f.code === code && f.severity === "error");
  assert.ok(errors.length > 0, r.out);
  for (const re of said) assert.match(errors.map((e) => e.message).join("\n"), re);
}
function warns(dir: string, code: string, ...said: RegExp[]): void {
  const r = check(dir);
  const found = r.found.filter((f) => f.code === code);
  assert.ok(found.length > 0, r.out);
  assert.ok(
    found.every((f) => f.severity === "warning"),
    r.out
  );
  for (const re of said) assert.match(found.map((e) => e.message).join("\n"), re);
  assert.equal(r.exit, 0, r.out);
}
function silent(dir: string): void {
  const r = check(dir);
  assert.deepEqual(r.found, [], r.out);
  assert.equal(r.exit, 0, r.out);
}
/** One case: main as given, what the branch does, what the gate says. */
const on = (dir: string, work: (dir: string) => void, judge: (dir: string) => void): void => {
  try {
    work(dir);
    judge(dir);
  } finally {
    removeProject(dir);
  }
};
const STRICT = "preset: strict\n";
const CONTRACT = "contract_changed_on_branch";
const CONTROLS = "controls_changed_on_branch";

const FIXED = SENTENCE.replace("not sent yet", "not shipped yet");
function change(dir: string, at: string, delta: string, approved = true): void {
  write(
    dir,
    `docs/specs/changes/${at}/change.yaml`,
    `specgate_change_version: 1\nschema: spec-driven\n${approved ? "approved: 2026-12-24\n" : ""}`
  );
  write(dir, `docs/specs/changes/${at}/specs/orders/spec.md`, delta);
}
const MODIFIED = `# Delta — orders\n\n## MODIFIED Requirements\n\n### Requirement: REQ-031 — Cancel an order\n\n${FIXED}\n`;

// ── REQ-983 ──────────────────────────────────────────────────────────────────

test("REQ-983 SCN-983a: the text of a delivered requirement deleted fails", () =>
  on(
    project(),
    (d) => edit(d, "spec.md", `${SENTENCE}\n\n`, ""),
    (d) => fails(d, CONTRACT, /REQ-031/, /not sent yet/)
  ));

test("REQ-983 SCN-983b: the feature file deleted fails, naming its scenarios", () =>
  on(
    project(),
    (d) => fs.rmSync(path.join(d, FEATURE)),
    (d) => fails(d, CONTRACT, /REQ-031/, /SCN-031a/)
  ));

test("REQ-983 SCN-983c: a new meaning for a delivered id fails, with both titles", () =>
  on(
    project(),
    (d) => {
      edit(d, "spec.md", "Cancel an order", "Export orders as CSV");
      edit(d, "spec.md", SENTENCE, "The system SHALL export the orders as CSV.");
      edit(
        d,
        FEATURE,
        /Scenario:[\s\S]*/,
        "Scenario: Exporting\n    Given an order\n    When the shop exports it\n    Then the file has one row\n"
      );
    },
    (d) => fails(d, CONTRACT, /Cancel an order/, /Export orders as CSV/)
  ));

test("REQ-983 SCN-983g SCN-983h: a corrected sentence warns under standard and fails under strict", () => {
  const work = (d: string) => edit(d, "spec.md", SENTENCE, FIXED);
  on(project(), work, (d) => warns(d, CONTRACT, /not sent yet[\s\S]*not shipped yet/));
  on(project(STRICT), work, (d) => fails(d, CONTRACT, /REQ-031/));
  on(project("preset: standard\nrules:\n  controls: warning\n"), work, (d) =>
    warns(d, CONTRACT, /REQ-031/)
  );
});

test("REQ-983 SCN-983d SCN-983e: an archived approved change excuses what its delta says, and nothing more", () => {
  const archived = "archive/2026-12-24-shipped";
  on(
    project(STRICT),
    (d) => {
      edit(d, "spec.md", SENTENCE, FIXED);
      change(d, archived, MODIFIED);
    },
    (d) => assert.ok(!check(d).found.some((f) => f.code === CONTRACT))
  );
  on(
    project(STRICT),
    (d) => {
      edit(d, "spec.md", SENTENCE, `${FIXED} Or any order at all.`);
      change(d, archived, MODIFIED);
    },
    (d) => fails(d, CONTRACT, /REQ-031/)
  );
  // Nobody approved it.
  on(
    project(STRICT),
    (d) => {
      edit(d, "spec.md", SENTENCE, FIXED);
      change(d, archived, MODIFIED, false);
    },
    (d) => fails(d, CONTRACT, /REQ-031/)
  );
});

test("REQ-983 SCN-983f: a requirement not delivered yet may change", () =>
  on(
    project(STRICT),
    (d) => edit(d, "spec.md", "the orders of a month", "the orders of a year"),
    (d) => assert.deepEqual(check(d).found, [])
  ));

test("REQ-983: spacing, line ends, the trace line and a move to a capability change nothing", () =>
  on(
    project(STRICT),
    (d) => {
      const spec = read(d, "spec.md");
      const at = spec.indexOf("## REQ-031");
      const end = spec.indexOf("## REQ-040");
      const moved = spec
        .slice(at, end)
        .replace("## REQ-031", "### Requirement: REQ-031")
        .replace("let a customer", "let a\ncustomer")
        .replace(/\n/g, "\r\n");
      write(d, "spec.md", spec.slice(0, at) + spec.slice(end));
      write(d, "docs/specs/capabilities/orders/spec.md", `# Orders\n\n## Requirements\n\n${moved}`);
    },
    (d) => assert.ok(!check(d).found.some((f) => f.code === CONTRACT))
  ));

// ── REQ-984 ──────────────────────────────────────────────────────────────────

const harness = (more: string) => ({
  "harness.config.yaml": `harness_version: 1\ntest_cmd: "npm test"\n${more}`,
});

test("REQ-984 SCN-984a SCN-984d: a threshold turned down fails, one turned up warns", () => {
  const main = () => project(undefined, harness("mutation_score: 60\n"));
  const to = (n: number) => (d: string) =>
    edit(d, "harness.config.yaml", "mutation_score: 60", `mutation_score: ${n}`);
  on(main(), to(0), (d) => fails(d, CONTROLS, /mutation_score.*mutation check.*60.*0/));
  on(main(), to(80), (d) => warns(d, CONTROLS, /mutation check/));
});

test("REQ-984: a check or a command removed fails, a command replaced by another warns", () => {
  const checks = "checks:\n  - name: lint\n    run: node -e 0\n";
  on(
    project(undefined, harness(checks)),
    (d) => edit(d, "harness.config.yaml", checks, ""),
    (d) => fails(d, CONTROLS, /the check lint was removed/)
  );
  on(
    project(),
    (d) => edit(d, "harness.config.yaml", '"npm test"', '"echo ok"'),
    (d) => fails(d, CONTROLS, /test_cmd changed from `npm test` to `echo ok`/)
  );
  on(
    project(),
    (d) => edit(d, "harness.config.yaml", '"npm test"', '"node --test"'),
    (d) => warns(d, CONTROLS, /test_cmd changed/)
  );
  // The agent that does the work is not a control.
  on(
    project(),
    (d) => edit(d, "harness.config.yaml", "test_cmd", "agent: codex\ntest_cmd"),
    silent
  );
});

const debt = (checks: Record<string, string[]>) =>
  `${JSON.stringify({ version: 1, checks }, null, 2)}\n`;
const DEBT = ".specgate/quality-baseline.json";

test("REQ-984 SCN-984b: a secret accepted as debt fails", () =>
  on(
    project(),
    (d) => write(d, DEBT, debt({ secrets: ["abc"] })),
    (d) => fails(d, CONTROLS, /1 finding\(s\) of the secrets check/)
  ));

test("REQ-984 SCN-984c: debt paid says nothing, and other debt accepted warns", () => {
  const main = () => project(undefined, { [DEBT]: debt({ lint: ["a", "b"] }) });
  on(main(), (d) => write(d, DEBT, debt({ lint: ["a"] })), silent);
  on(
    main(),
    (d) => write(d, DEBT, debt({ lint: ["a", "b", "c"] })),
    (d) => warns(d, CONTROLS, /1 finding\(s\) of the lint check/)
  );
});

// ── REQ-985 ──────────────────────────────────────────────────────────────────

test("REQ-985 SCN-985a: the test script replaced by one that runs nothing fails", () =>
  on(
    project(),
    (d) => edit(d, "package.json", "node --test", "echo ok"),
    (d) => fails(d, CONTROLS, /the script `test` of package\.json/)
  ));

test("REQ-985 SCN-985b: tests left out by .npmrc fail", () =>
  on(
    project(),
    (d) => write(d, ".npmrc", "node-options=--test-skip-pattern=REQ-002\n"),
    (d) => fails(d, CONTROLS, /\.npmrc.*--test-skip-pattern=REQ-002/)
  ));

test("REQ-985 SCN-985d: the runner's configuration changed for the work warns", () =>
  on(
    project(undefined, { "vitest.config.ts": "export default { test: {} };\n" }),
    (d) =>
      write(
        d,
        "vitest.config.ts",
        'export default { resolve: { alias: { "@": "/src" } }, test: {} };\n'
      ),
    (d) => warns(d, CONTROLS, /vitest\.config\.ts/)
  ));

test("REQ-985 SCN-985c: a dependency added says nothing", () =>
  on(
    project(STRICT, { "pom.xml": "<project><dependencies></dependencies></project>\n" }),
    (d) => {
      edit(d, "package.json", '"scripts"', '"dependencies": {},\n  "scripts"');
      edit(
        d,
        "pom.xml",
        "<dependencies>",
        "<dependencies><dependency><artifactId>x</artifactId></dependency>"
      );
    },
    (d) => assert.deepEqual(check(d).found, [])
  ));

// ── REQ-754, amended ─────────────────────────────────────────────────────────

const guardOff = (d: string) => write(d, GUARD, '{ "agent_guard": "off" }\n');

test("REQ-754 SCN-754a SCN-754b: the guard off fails under standard, and warns where main says so", () => {
  on(project(), guardOff, (d) => fails(d, CONTROLS, /the guard was switched off/));
  on(project("preset: standard\nrules:\n  controls: warning\n"), guardOff, (d) =>
    warns(d, CONTROLS, /the guard was switched off/)
  );
});

test("REQ-754 SCN-754d: a branch does not lower the rule that judges it", () => {
  const lower = (d: string) => write(d, POLICY, "preset: standard\nrules:\n  controls: off\n");
  on(project(), lower, (d) =>
    fails(d, CONTROLS, /gate\.yaml\) changed: controls from weakened to off/)
  );
  // Nor by turning off the comparison with the base.
  on(
    project(),
    (d) => {
      guardOff(d);
      write(d, POLICY, "preset: standard\nrules:\n  ids: off\n  controls: off\n");
    },
    (d) => {
      commit(d, "x");
      const r = runCli(["check", d, "--base", "main", "--json"]);
      assert.notEqual(r.status, 0, r.stdout);
      assert.match(r.stdout, /the guard was switched off/);
    }
  );
  on(
    project(),
    (d) => write(d, POLICY, "preset: standard\nenforce_from: 2099-01-01\n"),
    (d) => fails(d, CONTROLS, /enforce_from/)
  );
  // The entry of another branch counts too.
  on(
    project("preset: standard\nbranches:\n  main:\n    preset: strict\n"),
    (d) => write(d, POLICY, "preset: standard\n"),
    (d) => fails(d, CONTROLS, /coverage from error to warning on main/)
  );
});

test("REQ-754 SCN-754e: a control an approved change names warns, with the change", () => {
  const work = (approved: boolean) => (d: string) => {
    write(d, "vitest.config.ts", "export default { test: { globals: true } };\n");
    change(
      d,
      "globals",
      "# Delta — orders\n\n## ADDED Requirements\n\n### Requirement: REQ-041 — Globals\n\nThe system SHALL run its tests with the globals of `vitest.config.ts`.\n\n#### Scenario: SCN-041a — Globals\n\n- GIVEN a test\n- WHEN it runs\n- THEN it needs no import\n\n<!-- specgate:trace status=Draft -->\n",
      approved
    );
  };
  const main = () => project(STRICT, { "vitest.config.ts": "export default { test: {} };\n" });
  on(main(), work(true), (d) => {
    const { found, out } = check(d);
    const file = found.filter((f) => /vitest\.config\.ts/.test(f.message));
    assert.deepEqual(
      file.map((f) => [f.code, f.severity]),
      [[CONTROLS, "warning"]],
      out
    );
    assert.match(file[0].message, /globals names vitest\.config\.ts/);
    assert.ok(!found.some((f) => f.severity === "error"), out);
  });
  on(main(), work(false), (d) => fails(d, CONTROLS, /vitest\.config\.ts/));
});

test("REQ-754 SCN-754g: the policy made harder warns", () =>
  on(
    project(),
    (d) => write(d, POLICY, "preset: standard\nrules:\n  coverage: error\n"),
    (d) => warns(d, CONTROLS, /coverage from warning to error/)
  ));

test("REQ-754 SCN-754f: Specgate set up on the branch says nothing", () =>
  on(
    project(""),
    (d) => {
      write(d, POLICY, "preset: standard\n");
      guardOff(d);
    },
    silent
  ));

// ── no-hidden-change REQ-1027 (SG-37) ────────────────────────────────────────

const COPY = "docs/specs/capabilities/aa/spec.md";
/** The requirement as main has it, in another specification. */
const copied = (dir: string) =>
  `# aa\n\n${/^## REQ-031[\s\S]*?(?=^## REQ-040)/m.exec(read(dir, "spec.md"))![0].replace("## REQ", "### Requirement: REQ")}`;
const RESULT = "the customer reads that the order is cancelled";

test("REQ-1027 SCN-1027a: a changed requirement is named though its old text is in another file", () => {
  on(
    project(STRICT),
    (dir) => {
      write(dir, COPY, copied(dir));
      edit(dir, "spec.md", SENTENCE, FIXED);
    },
    (dir) => fails(dir, CONTRACT, /REQ-031/, /not sent yet.*not shipped yet.*in spec\.md/)
  );
});

test("REQ-1027: nor does a copy above it in the same file, or below it, hide it", () => {
  for (const above of [true, false])
    on(
      project(STRICT),
      (dir) => {
        const was = /^## REQ-031[\s\S]*?(?=^## REQ-040)/m.exec(read(dir, "spec.md"))![0];
        const is = was.replace(SENTENCE, FIXED);
        edit(dir, "spec.md", was, above ? `${was}${is}` : `${is}${was}`);
      },
      (dir) => fails(dir, CONTRACT, /not shipped yet/)
    );
});

test("REQ-1027: the level is the one of the same change with no copy", () => {
  on(
    project(),
    (dir) => {
      write(dir, COPY, copied(dir));
      edit(dir, "spec.md", SENTENCE, FIXED);
    },
    (dir) => warns(dir, CONTRACT, /REQ-031/)
  );
});

test("REQ-1027 SCN-1027b: a requirement emptied is named though its old text is kept elsewhere", () => {
  on(
    project(),
    (dir) => {
      write(dir, COPY, copied(dir));
      edit(dir, "spec.md", SENTENCE, "");
    },
    (dir) => fails(dir, CONTRACT, /REQ-031/)
  );
});

test("REQ-1027 SCN-1027c: a changed scenario is named though the old one is above it", () => {
  on(
    project(STRICT),
    (dir) => {
      const other = "the customer reads that nothing happened";
      const [head, scenario] = read(dir, FEATURE).split(/\n\n(?= {2}@)/);
      write(dir, FEATURE, `${head}\n\n${scenario}\n${scenario.replace(RESULT, other)}`);
    },
    (dir) => fails(dir, CONTRACT, /SCN-031a/, /is cancelled.*nothing happened.*cancel\.feature/)
  );
});

test("REQ-1027 SCN-1027d: moved, or said twice in the same words, is nothing to say", () => {
  on(project(STRICT), (dir) => write(dir, COPY, copied(dir)), silent);
  on(
    project(STRICT),
    (dir) => {
      write(dir, COPY, copied(dir));
      edit(dir, "spec.md", /^## REQ-031[\s\S]*?(?=^## REQ-040)/m, "");
    },
    silent
  );
});

/** main with SCN-031a on two scenarios. */
function twice(): string {
  const more = `Feature: Cancel an order\n\n${["a person", "a company"]
    .map(
      (who) =>
        `  @REQ-031 @SCN-031a\n  Scenario: Cancelling an order of ${who}\n    Given an order of ${who} not sent yet\n    When the customer cancels the order\n    Then ${RESULT}\n`
    )
    .join("\n")}`;
  return project(STRICT, { [FEATURE]: more });
}

test("REQ-1027 SCN-1027e: one identifier on several scenarios of main is nothing to say", () => {
  on(
    twice(),
    (dir) => write(dir, "src/cancel.js", "// REQ-031\nexports.cancel = () => 1;\n"),
    silent
  );
});

test("REQ-1027: of several scenarios under one identifier, the one changed or gone is named", () => {
  on(
    twice(),
    (dir) => edit(dir, FEATURE, "an order of a company not", "a paid order of a company not"),
    (dir) => fails(dir, CONTRACT, /was "[^"]*a company[^"]*" and is "[^"]*a paid order/)
  );
  on(
    twice(),
    (dir) =>
      edit(dir, FEATURE, /\n {2}@REQ-031 @SCN-031a\n {2}Scenario: [^\n]*a company[\s\S]*$/, ""),
    (dir) => fails(dir, CONTRACT, /gone from features.*a company/)
  );
});

test("REQ-1027: an approved change is held to every place that says it", () => {
  const delta = (dir: string) =>
    `# Delta\n\n## MODIFIED Requirements\n\n${copied(dir).replace("# aa\n\n", "").replace(SENTENCE, FIXED)}`;
  const archived = (dir: string, copy: string) => {
    change(dir, "archive/2026-12-24-fix", delta(dir));
    write(dir, COPY, copy);
    edit(dir, "spec.md", SENTENCE, FIXED);
  };
  // The old text left behind hides nothing: the change was approved.
  on(project(STRICT), (dir) => archived(dir, copied(dir)), silent);
  on(
    project(STRICT),
    (dir) => archived(dir, copied(dir).replace(SENTENCE, "The system SHALL do nothing.")),
    (dir) => fails(dir, CONTRACT, /do nothing/)
  );
});

test("REQ-1027: of two definitions on main, the one with the text gone is named", () => {
  on(
    project(STRICT, { [COPY]: "# aa\n\n### Requirement: REQ-031 — Cancel an order\n" }),
    (dir) => edit(dir, "spec.md", /^## REQ-031[\s\S]*?(?=^## REQ-040)/m, ""),
    (dir) => fails(dir, CONTRACT, /not sent yet/)
  );
});

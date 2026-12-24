"use strict";

/**
 * promises-kept: what is said to be on does its work. The strict scan reads the
 * project's language (REQ-1024), a folder with source files is adopted
 * (REQ-1025), and a gate that no longer blocks in CI is named (REQ-1026).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
import { cli, runCli } from "../helpers/cli";
import { git, write } from "../helpers/project";
import { ciGateChanges } from "../../packages/core/src/domain/CiGateControls";

const cliIn = (cwd: string, ...args: string[]) => runCli(args, { cwd });
const made: string[] = [];
test.after(() => {
  for (const d of made)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/** A folder of its own with these files. */
function folder(files: Record<string, string>): string {
  const own = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "specgate-kept-")));
  made.push(own);
  const dir = path.join(own, "shop");
  fs.mkdirSync(dir);
  for (const [rel, text] of Object.entries(files)) write(dir, rel, text);
  return dir;
}

const strict = (dir: string) => {
  const r = cli("quality", "init", "--level", "strict", "--project-dir", dir, "--json");
  assert.equal(r.status, 0, r.stderr);
  const yaml: string = fs.readFileSync(path.join(dir, "harness.config.yaml"), "utf8");
  return {
    off: JSON.parse(r.stdout).quality.off as { check: string; reason: string }[],
    scans: yaml.split("\n").filter((l: string) => /^ {4}run: "semgrep /.test(l)),
  };
};
const POM = "<project><groupId>com.shop</groupId></project>\n";
const NODE = '{"name":"shop","scripts":{"test":"node --test"}}\n';
const NODE_RULES =
  "--config p/typescript --config p/react --config r/javascript.browser.security.eval-detected.eval-detected --config r/javascript.lang.security.detect-child-process.detect-child-process --sarif";

test("REQ-1024 SCN-1024a: a Python project gets the rules of Python", () => {
  const { scans } = strict(folder({ "app.py": "x = 1\n", "pyproject.toml": "[project]\n" }));
  assert.equal(scans.length, 1);
  assert.match(scans[0], /--config p\/python /);
  assert.doesNotMatch(scans[0], /typescript|react|javascript/);
});

test("REQ-1024 SCN-1024b: two languages in one repository, one scan with the rules of both", () => {
  const { scans } = strict(
    folder({ "pom.xml": POM, "src/main/java/A.java": "class A {}\n", "scripts/load.py": "x = 1\n" })
  );
  assert.equal(scans.length, 1);
  assert.match(scans[0], /--config p\/java --config p\/python --sarif/);
});

test("REQ-1024 SCN-1024c: a language with no rules has no scan, and is told so", () => {
  const { scans, off } = strict(folder({ "app/Main.hs": "main = print 1\n" }));
  assert.deepEqual(scans, []);
  assert.match(off.find((o) => o.check === "semgrep")?.reason ?? "", /does not exist.*Python/);
});

test("REQ-1024 SCN-1024d: a Node project keeps its command, whatever its folders of dependencies hold", () => {
  const { scans } = strict(
    folder({
      "package.json": NODE,
      "src/a.ts": "export {};\n",
      "node_modules/gyp/gyp.py": "x = 1\n",
      ".venv/lib/a.py": "x = 1\n",
    })
  );
  assert.equal(scans.length, 1);
  assert.ok(scans[0].includes(NODE_RULES), scans[0]);
});

test("REQ-1024: a Gradle build script in Kotlin is not an application in Kotlin", () => {
  const files = {
    "build.gradle.kts": "plugins { java }\n",
    "src/main/java/A.java": "class A {}\n",
  };
  assert.match(strict(folder(files)).scans[0], /scan --config p\/java --sarif/);
});

test("REQ-1024: what git ignores is not the project's", () => {
  const dir = folder({
    "package.json": NODE,
    "src/a.ts": "export {};\n",
    ".gitignore": "generated/\n",
    "generated/a.py": "x = 1\n",
  });
  git(dir, "init", "-q");
  assert.doesNotMatch(strict(dir).scans[0], /python/);
});

const init = (dir: string, ...more: string[]) => cliIn(dir, "init", "--yes", ...more);
const PYTHON = {
  "app.py": "x = 1\n",
  "requirements.txt": "flask\n",
  "test_app.py": "import app\n",
};

test("REQ-1025 SCN-1025a: a Python project with requirements.txt is adopted in place", () => {
  const dir = folder(PYTHON);
  const r = init(dir, "--no-agents");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(path.join(dir, "my-spec-driven-app")), "no project inside the project");
  assert.match(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"), /^Stack: Python/m);
  assert.equal(fs.readFileSync(path.join(dir, "app.py"), "utf8"), "x = 1\n");
});

test("REQ-1025 SCN-1025b: source files with no build file are code", () => {
  for (const file of ["src/main.lua", "jobs/pay.cbl"]) {
    const dir = folder({ [file]: "x\n" });
    const r = init(dir, "--no-agents");
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!fs.existsSync(path.join(dir, "my-spec-driven-app")), file);
    const agents = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    // No build file says it: the person does, as REQ-608 has it.
    assert.match(agents, /^Stack: TBD/m);
    assert.doesNotMatch(agents, /new project/);
  }
});

test("REQ-1025: PHP and Ruby are recognised by their build file", () => {
  for (const [file, stack] of [
    ["composer.json", /^Stack: PHP/m],
    ["Gemfile", /^Stack: Ruby/m],
  ] as const) {
    const dir = folder({ [file]: file === "Gemfile" ? 'gem "rack"\n' : "{}\n" });
    init(dir, "--no-agents");
    assert.match(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8"), stack);
  }
});

test("REQ-1025 SCN-1025c: --new asks for a new project, and gets it", () => {
  const r = init(folder(PYTHON), "--new", "--dry-run");
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout + r.stderr, /adopting this repository/);
});

test("REQ-1025 SCN-1025d: a folder with no code gets the project it gets today", () => {
  for (const files of [
    { "README.md": "# Shop\n" },
    // Dependencies and another repository inside are not this folder's code.
    {
      "README.md": "# Shop\n",
      "node_modules/a/a.js": "1\n",
      "other/.git/HEAD": "x\n",
      "other/a.py": "1\n",
    },
  ] as Record<string, string>[]) {
    const r = init(folder(files), "--dry-run");
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /adopting this repository/);
  }
});

const FLOW = ".github/workflows/spec-gate.yml";
const GATE = `name: Spec gate
on:
  pull_request:
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - name: The gate
        run: |
          npx @rsaglobaltech/specgate@1.11.0 check . --test-cmd 'npm test || true' --base origin/main
      - name: Drift
        run: echo done
`;
const GITLAB = `# Generated by ci init
spec-gate:
  image: node:22
  stage: test
  script:
    - npm install
    - |
      npx @rsaglobaltech/specgate@1.11.0 check . --test-cmd 'npm test'
    - echo done
`;
const AZURE = `steps:
  - script: npm install
  - script: |
      npx @rsaglobaltech/specgate@1.11.0 check .
    displayName: The gate
`;
const JENKINS = `// https://example.org
pipeline {
    agent any
    stages {
        stage('Spec gate') {
            steps {
                sh '''
                    npm install
                    npx @rsaglobaltech/specgate@1.11.0 check . --test-cmd 'npm test'
                '''
            }
        }
    }
}
`;
type Files = Record<string, string>;
const changes = (before: Files, after: Files) =>
  ciGateChanges(new Map(Object.entries(before)), new Map(Object.entries(after)));
/** One file of main, and what a branch does to its text. */
const edited = (file: string, was: string, from: string, to: string) => {
  assert.ok(was.includes(from), `${file} has no ${from}`);
  return changes({ [file]: was }, { [file]: was.replace(from, () => to) });
};
const step = (line: string) =>
  edited(FLOW, GATE, "      - name: The gate\n", `      - name: The gate\n        ${line}\n`);
const run = (tail: string) => edited(FLOW, GATE, "--base origin/main", `--base origin/main${tail}`);

test("REQ-1026: each way a CI has of going on when the gate fails is one weakened control", () => {
  const cases: [string, ReturnType<typeof changes>, RegExp][] = [
    [FLOW, step("continue-on-error: true"), /continue-on-error/],
    [FLOW, step("continue-on-error: ${{ true }}"), /continue-on-error/],
    [FLOW, step("if: false"), /if: false/],
    [FLOW, step("if: ${{ false && github.ref }}"), /if:/],
    [
      FLOW,
      edited(FLOW, GATE, "    runs-on", "    continue-on-error: true\n    runs-on"),
      /continue-on-error/,
    ],
    [FLOW, run(" || true"), /\|\| true/],
    [FLOW, run(' || echo "not today"'), /\|\| echo/],
    [FLOW, run(" || { echo no; }"), /\|\|/],
    [FLOW, run(" | tee gate.log"), /\| tee/],
    [
      ".gitlab-ci.yml",
      edited(".gitlab-ci.yml", GITLAB, "  stage: test\n", "  allow_failure: true\n"),
      /allow_failure/,
    ],
    [
      ".gitlab-ci.yml",
      edited(".gitlab-ci.yml", GITLAB, "  stage: test\n", "  rules:\n  - when: never\n"),
      /when: never/,
    ],
    [
      "azure-pipelines.yml",
      edited(
        "azure-pipelines.yml",
        AZURE,
        "    displayName",
        "    continueOnError: true\n    displayName"
      ),
      /continueOnError/,
    ],
    [
      "azure-pipelines.yml",
      edited("azure-pipelines.yml", AZURE, "check .\n", "check .\n      exit 0\n"),
      /exit 0/,
    ],
    [
      "Jenkinsfile",
      changes(
        { Jenkinsfile: JENKINS },
        {
          Jenkinsfile: JENKINS.replace(
            "sh '''",
            "catchError(buildResult: 'SUCCESS') { sh '''"
          ).replace("'''\n            }", "''' }\n            }"),
        }
      ),
      /catchError/,
    ],
    [
      "Jenkinsfile",
      edited("Jenkinsfile", JENKINS, "'npm test'\n", "'npm test' || true\n"),
      /\|\| true/,
    ],
    [
      "Jenkinsfile",
      edited(
        "Jenkinsfile",
        JENKINS,
        "            steps {",
        "            when { expression { false } }\n            steps {"
      ),
      /when/,
    ],
  ];
  for (const [file, found, said] of cases) {
    assert.equal(found.length, 1, `${said}: ${JSON.stringify(found)}`);
    assert.equal(found[0].file, file);
    assert.equal(found[0].weakens, true);
    assert.match(found[0].what, said);
    assert.ok(found[0].what.includes(file));
  }
});

test("REQ-1026: a change that leaves the gate blocking is not named", () => {
  const quiet: [string, ReturnType<typeof changes>][] = [
    ["not on error", step("continue-on-error: false")],
    ["one system of a matrix", step("continue-on-error: ${{ matrix.experimental }}")],
    ["a condition", step("if: github.event_name == 'pull_request'")],
    ["said, and it fails", run(" || { echo no; exit 1; }")],
    ["then the next", run(" && npm run docs")],
    [
      "another step",
      edited(FLOW, GATE, "- name: Drift\n", "- name: Drift\n        continue-on-error: true\n"),
    ],
    [
      "a log with pipefail",
      changes(
        { [FLOW]: GATE },
        {
          [FLOW]: GATE.replace("npx @rsa", "set -o pipefail\n          npx @rsa").replace(
            "origin/main",
            "origin/main | tee a.log"
          ),
        }
      ),
    ],
    [
      "GitLab's shell keeps the failure of a pipe",
      edited(".gitlab-ci.yml", GITLAB, "'npm test'\n", "'npm test' | tee a.log\n"),
    ],
    ["a comment", edited(FLOW, GATE, "          npx", "          # || true\n          npx")],
    [
      "a second gate that may fail",
      edited(
        FLOW,
        GATE,
        "      - name: Drift\n        run: echo done\n",
        "      - run: npx specgate check --json\n        continue-on-error: true\n"
      ),
    ],
    [
      "by a script of the project",
      changes(
        { [FLOW]: GATE },
        {
          [FLOW]: GATE.replace(/npx @rsa.*/, "npm run gate"),
          "package.json": '{"scripts":{"gate":"specgate check ."}}',
        }
      ),
    ],
    ["to another file", changes({ [FLOW]: GATE }, { ".github/workflows/ci.yml": GATE })],
    ["already loose on main", changes({ [FLOW]: GATE.replace("origin/main", "x || true") }, {})],
    ["no CI", changes({}, { [FLOW]: GATE })],
  ];
  for (const [why, found] of quiet) assert.deepEqual(found, [], why);
});

test("REQ-1026: the gate gone from CI is named with the file that ran it", () => {
  const gone = changes(
    { [FLOW]: GATE },
    { ".github/workflows/ci.yml": GATE.replace(/npx @rsa.*/, "npm test") }
  );
  assert.equal(gone.length, 1);
  assert.equal(gone[0].file, FLOW);
  assert.equal(gone[0].weakens, true);
  // Written out, or commented, is not run.
  for (const said of ["echo npx specgate check", "# npx specgate check"])
    assert.equal(
      edited(FLOW, GATE, "npx @rsaglobaltech/specgate@1.11.0 check", said).length,
      1,
      said
    );
});

test("REQ-1026: moved to another file where it no longer blocks", () => {
  const to = ".github/workflows/ci.yml";
  const found = changes(
    { [FLOW]: GATE },
    { [to]: GATE.replace("origin/main", "origin/main || true") }
  );
  assert.equal(found.length, 1);
  assert.match(found[0].what, /\|\| true/);
  assert.equal(found[0].file, to);
});

test("REQ-1026: a file made to be slow is read in a moment", () => {
  const text = `${"      - run: npx specgate check | ".repeat(4000)}\n${"{ '".repeat(20000)}\n${"- ".repeat(20000)}`;
  const from = Date.now();
  for (const f of [FLOW, ".gitlab-ci.yml", "Jenkinsfile"])
    changes({ [f]: text }, { [f]: `${text} ` });
  assert.ok(Date.now() - from < 5000);
});

/** A project whose main holds this CI file; the branch is `work`. */
function gated(file: string, text: string): string {
  const dir = folder({
    "package.json": '{"name":"shop","version":"1.0.0","scripts":{"test":"node --test"}}\n',
    "a.test.js": 'require("node:test")("a", () => {});\n',
    [file]: text,
  });
  assert.equal(cliIn(dir, "adopt", "--no-agents").status, 0);
  write(dir, ".specgate/gate.yaml", "preset: standard\n");
  git(dir, "init", "-q", "-b", "main");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "main");
  git(dir, "checkout", "-qb", "work");
  return dir;
}
/** What the gate says of the branch about its controls. */
function judged(dir: string) {
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "work");
  const r = cliIn(dir, "check", "--base", "main", "--json");
  const found = (
    JSON.parse(r.stdout).stages as {
      findings: { code: string; severity: string; message: string }[];
    }[]
  )
    .flatMap((s) => s.findings)
    .filter((f) => f.code === "controls_changed_on_branch");
  return { exit: r.status, found, out: r.stdout };
}

test("REQ-1026 SCN-1026a: the gate's step goes on when it fails", () => {
  const dir = gated(FLOW, GATE);
  write(
    dir,
    FLOW,
    GATE.replace("- name: The gate\n", "- name: The gate\n        continue-on-error: true\n")
  );
  const r = judged(dir);
  assert.notEqual(r.exit, 0, r.out);
  assert.equal(r.found.length, 1, r.out);
  assert.equal(r.found[0].severity, "error");
  assert.match(r.found[0].message, /spec-gate\.yml.*continue-on-error/);
});

test("REQ-1026 SCN-1026b: a command that always succeeds", () => {
  const dir = gated(".gitlab-ci.yml", GITLAB);
  write(dir, ".gitlab-ci.yml", GITLAB.replace("'npm test'", "'npm test' || true"));
  const r = judged(dir);
  assert.notEqual(r.exit, 0, r.out);
  assert.match(r.found[0].message, /\.gitlab-ci\.yml/);
});

test("REQ-1026 SCN-1026c: the gate removed from CI", () => {
  const dir = gated(FLOW, GATE);
  fs.rmSync(path.join(dir, FLOW));
  const r = judged(dir);
  assert.notEqual(r.exit, 0, r.out);
  assert.match(r.found[0].message, /spec-gate\.yml/);
});

test("REQ-1026 SCN-1026d: ordinary work on CI", () => {
  const dir = gated(FLOW, GATE);
  fs.rmSync(path.join(dir, FLOW));
  write(
    dir,
    ".github/workflows/ci.yml",
    `${GATE.replace("'22'", "'24'")}  nightly:\n    runs-on: ubuntu-latest\n    continue-on-error: true\n    steps:\n      - run: npm run bench\n`
  );
  const r = judged(dir);
  assert.deepEqual(r.found, [], r.out);
  assert.equal(r.exit, 0, r.out);
});

test("REQ-1026 SCN-1026e: an approved change names the file", () => {
  const dir = gated(FLOW, GATE);
  write(
    dir,
    FLOW,
    GATE.replace("- name: The gate\n", "- name: The gate\n        continue-on-error: true\n")
  );
  const at = "docs/specs/changes/loose-gate";
  write(
    dir,
    `${at}/change.yaml`,
    "specgate_change_version: 1\nschema: spec-driven\napproved: 2026-12-24\n"
  );
  write(dir, `${at}/design.md`, `# Design\n\nThe step of ${FLOW} reports for two weeks.\n`);
  const r = judged(dir);
  const ours = r.found.filter((f) => /spec-gate\.yml/.test(f.message));
  assert.equal(ours.length, 1, r.out);
  assert.equal(ours[0].severity, "warning");
});

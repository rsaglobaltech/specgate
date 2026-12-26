/**
 * reviewed-controls REQ-985: what the reader of the test settings sees, and
 * that no text of a branch keeps it busy (a pull request must not hang CI).
 */
import test = require("node:test");
import assert = require("node:assert/strict");
import { contractDifferences, contractOf } from "../../src/domain/ContractChange";
import {
  alwaysSucceeds,
  leftOut,
  scriptsCalled,
  testRunChanges,
} from "../../src/domain/TestRunControls";

const NONE = { before: ["npm test"], after: ["npm test"] };
const changes = (file: string, before: string, after: string, commands = NONE) =>
  testRunChanges(new Map([[file, before]]), new Map([[file, after]]), commands);

test("REQ-985: a command that cannot fail is told from one that can", () => {
  for (const c of [
    "true",
    "echo ok",
    "exit 0",
    ":",
    "jest || true",
    "jest; exit 0",
    'echo "a && b"',
  ])
    assert.ok(alwaysSucceeds(c), c);
  for (const c of ["jest", "echo start && jest", "jest || exit 1", "npm test", "jest;"])
    assert.ok(!alwaysSucceeds(c), c);
});

test("REQ-985: the options that leave tests out, by runner", () => {
  const of = (s: string) => [...leftOut(s)];
  assert.deepEqual(of('jest --ci -t "REQ-1|REQ-2"'), ['jest -t "REQ-1|REQ-2"']);
  assert.deepEqual(of("mocha -g cancel"), ["mocha -g cancel"]);
  assert.deepEqual(of('pytest -q -k "not slow"'), ['pytest -k "not slow"']);
  assert.deepEqual(of("jest && tar -t x"), []);
  assert.deepEqual(of('exclude: ["a/**", "b/**"]').sort(), ['exclude "a/**"', 'exclude "b/**"']);
  assert.deepEqual(of('// exclude: ["a/**"]\n\n# --test-only'), []);
  assert.ok(of("mvn test -DskipTests").length === 1);
});

test("REQ-985: the part of a pom and of a Gradle file that says how the tests run", () => {
  const pom = (config: string, version = "3.0") =>
    `<project><!-- <skipTests>true</skipTests> --><plugin><artifactId>other</artifactId></plugin><plugin><artifactId>maven-surefire-plugin</artifactId><version>${version}</version>${config}</plugin></project>`;
  const skipped = changes(
    "pom.xml",
    pom(""),
    pom("<configuration><skipTests>true</skipTests></configuration>")
  );
  assert.equal(skipped.length, 1);
  assert.ok(skipped[0].weakens);
  assert.deepEqual(changes("pom.xml", pom(""), pom("", "3.1")), []);

  const gradle = (inTest: string, deps = "") =>
    `dependencies { testImplementation 'x'${deps} }\ntasks.named('test') {\n  useJUnitPlatform()\n  if (x) { y() }${inTest}\n}\n`;
  const excluded = changes("build.gradle", gradle(""), gradle("\n  exclude '**/Slow*'"));
  assert.equal(excluded.length, 1);
  assert.ok(excluded[0].weakens);
  assert.deepEqual(changes("build.gradle", gradle(""), gradle("", "\n implementation 'z'")), []);
});

test("REQ-985: the scripts a command calls, and theirs", () => {
  const scripts = { test: "npm run --silent unit", unit: "jest", pretest: "tsc", other: "x" };
  assert.deepEqual(scriptsCalled("npm --silent test", scripts).sort(), ["pretest", "test", "unit"]);
});

test("REQ-983 REQ-985: text made to keep a reader busy is read at once", () => {
  const n = 40_000;
  const of = (file: string) => (s: string) => void changes(file, "", s);
  const spec = (s: string) =>
    void contractDifferences(contractOf(new Map([["spec.md", s]])), contractOf(new Map()));
  const hostile: Array<[string, (s: string) => void, string]> = [
    ["comments never closed", spec, "## REQ-001 — A\n" + "<!--".repeat(n)],
    ["blank lines", spec, "## REQ-001 — A\n" + "\n".repeat(n)],
    ["plugins never closed", of("pom.xml"), "<plugin>".repeat(n)],
    ["plugins never opened", of("pom.xml"), "</plugin>".repeat(n)],
    [
      "dependencies",
      of("pom.xml"),
      `<plugin><artifactId>maven-surefire-plugin</artifactId>${"<dependencies>".repeat(n)}</plugin>`,
    ],
    ["pom comments", of("pom.xml"), "<!--".repeat(n)],
    ["gradle words", of("build.gradle"), "test ".repeat(n)],
    ["gradle braces", of("build.gradle"), "test {".repeat(n)],
    ["gradle conditions", of("build.gradle"), `test { ${"onlyIf {".repeat(n)}`],
    ["runner names", of("vitest.config.ts"), "jest ".repeat(n)],
    ["lists never closed", of("vitest.config.ts"), "exclude: [".repeat(n)],
    ["blank settings", of("vitest.config.ts"), "\n".repeat(n)],
    ["ini sections", of("tox.ini"), "\n".repeat(n)],
    ["npmrc", of(".npmrc"), "\n".repeat(n)],
    ["npm flags", (s) => void scriptsCalled(s, {}), `npm${" --a".repeat(n)} !`],
    ["echo and spaces", (s) => void alwaysSucceeds(s), `x; echo${" ".repeat(n)}&`],
    ["a pattern never closed", of("jest.config.js"), "grep: /" + "\\a".repeat(40)],
    [
      "a pattern never closed in a list",
      of("jest.config.js"),
      "exclude: [/" + "\\a".repeat(40) + "]",
    ],
  ];
  for (const [name, run, text] of hostile) {
    const from = performance.now();
    run(text);
    const ms = performance.now() - from;
    assert.ok(ms < 1500, `${name}: ${Math.round(ms)} ms`);
  }
});

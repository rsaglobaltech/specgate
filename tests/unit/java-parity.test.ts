"use strict";

/**
 * REQ-943…REQ-947 — a Gradle project gets Maven's checks, every image is
 * exact, SonarQube's check runs in Docker, config sets volumes, and Kotlin
 * classes are changed classes (#622).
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
const FIXTURE = path.join(ROOT_DIR, "tests", "fixtures", "quality-gradle-strict");
const NL = String.fromCharCode(10);

const { readQuality, changedClasses } = require("../../packages/core/src/domain/QualityChecks");
const { readHarnessConfig } = require("../../packages/core/src/infrastructure/HarnessConfigFile");

const madeDirs: string[] = [];
require("node:test").after(() => {
  for (const d of madeDirs)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

function tmp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-java-"));
  madeDirs.push(dir);
  return dir;
}
const w = (dir: string, rel: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};
const sg = (dir: string, ...args: string[]) =>
  spawnSync(process.execPath, [CLI, ...args, "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", SPECGATE_BASE: "main" },
  });
const json = (r: { stdout: string }) => JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
const config = (dir: string) => fs.readFileSync(path.join(dir, "harness.config.yaml"), "utf8");
const git = (dir: string, ...args: string[]) =>
  spawnSync("git", args, { cwd: dir, encoding: "utf8" });
type Check = { name: string; run: string; image: string; sarif?: string; report?: unknown };
const checksOf = (dir: string): Map<string, Check> =>
  new Map(readHarnessConfig(dir).quality.checks.map((c: Check) => [c.name, c]));

const PLUGINS = [
  "plugins {",
  "  id 'java'",
  "  id 'jacoco'",
  "  id 'pmd'",
  "  id 'com.github.spotbugs' version '6.5.15'",
  "  id 'info.solidsoft.pitest' version '1.19.0'",
  "}",
  "java { toolchain { languageVersion = JavaLanguageVersion.of(21) } }",
  "",
].join(NL);

test("REQ-943 SCN-943a: strict for a Gradle project with the plugins", () => {
  const dir = tmp();
  w(dir, "build.gradle", PLUGINS);
  const r = sg(dir, "quality", "init", "--level", "strict");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const by = checksOf(dir);
  for (const name of ["coverage", "spotbugs", "pmd", "mutation"]) {
    assert.ok(by.has(name), `${name} missing: ${config(dir)}`);
    assert.equal(by.get(name)!.image, "gradle:9.9.4-jdk21");
    assert.match(by.get(name)!.run, /(^|&& )gradle --no-daemon/);
  }
  assert.equal(by.get("spotbugs")!.sarif, "build/reports/spotbugs/main.sarif");
  assert.equal(by.get("pmd")!.sarif, "build/reports/pmd/main.sarif.json");
  assert.deepEqual(by.get("mutation")!.report, {
    format: "pit",
    path: "build/reports/pitest/mutations.xml",
  });
  assert.match(by.get("mutation")!.run, /-PspecgateTargets=\{changed_classes\}/);
});

test("REQ-943 SCN-943b: a plugin the build lacks is written commented", () => {
  const dir = tmp();
  w(dir, "build.gradle", "plugins {\n  id 'java'\n  id 'jacoco'\n}\n");
  w(dir, "gradlew", "#!/bin/sh\n");
  w(
    dir,
    "gradle/wrapper/gradle-wrapper.properties",
    "distributionUrl=https\\://services.gradle.org/distributions/gradle-8.14-bin.zip\n"
  );
  const r = sg(dir, "quality", "init", "--level", "strict");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const text = config(dir);
  assert.match(text, /com\.github\.spotbugs[\s\S]*# - name: spotbugs/);
  assert.match(text, /Gradle 9\.4[\s\S]*# - name: pmd/);
  assert.match(text, /info\.solidsoft\.pitest[\s\S]*# - name: mutation/);
  assert.match(checksOf(dir).get("coverage")!.run, /^\.\/gradlew --no-daemon/);
});

test("REQ-944 SCN-944a: no image floats", () => {
  const maven = tmp();
  w(maven, "pom.xml", "<project/>");
  const gradle = tmp();
  w(gradle, "build.gradle", PLUGINS);
  const node = tmp();
  w(
    node,
    "package.json",
    JSON.stringify({
      devDependencies: { typescript: "5", vitest: "2", "@vitest/coverage-v8": "2" },
    })
  );
  for (const dir of [maven, gradle, node]) {
    assert.equal(sg(dir, "quality", "init", "--level", "strict").status, 0);
    const images = [...config(dir).matchAll(/^\s*#?\s*image: (\S+)$/gm)].map((m) => m[1]);
    assert.ok(images.length > 0, config(dir));
    for (const image of images) {
      assert.match(image, /:v?\d+\.\d+\.\d+/, `${image} floats`);
    }
  }
});

test("REQ-225 SCN-225c: --force keeps the person's thresholds", () => {
  const dir = tmp();
  w(dir, "pom.xml", "<project/>");
  w(
    dir,
    "harness.config.yaml",
    [
      "harness_version: 1",
      'test_cmd: "mvn -B test"',
      "diff_coverage: 90",
      "mutation_score: 60",
      "checks:",
      "  - name: old",
      '    run: "echo old"',
      "    runner: local",
      "",
    ].join(NL)
  );
  assert.equal(sg(dir, "quality", "init", "--force").status, 0);
  const text = config(dir);
  assert.match(text, /^diff_coverage: 90$/m);
  assert.match(text, /^mutation_score: 60$/m);
  assert.doesNotMatch(text, /name: old/);
});

test("REQ-945 SCN-945a: builtin:sonar alone runs in Docker", () => {
  const { config: c, errors } = readQuality({
    checks: [{ name: "sonar", run: "builtin:sonar", sarif: ".specgate/quality/sonar.sarif" }],
  });
  assert.deepEqual(errors, []);
  assert.equal(c.checks[0].runner, "docker");
});

test("REQ-946 SCN-946a: volumes are set, a host folder refused", () => {
  const dir = tmp();
  w(
    dir,
    "harness.config.yaml",
    [
      "harness_version: 1",
      "checks:",
      "  - name: coverage",
      '    run: "mvn test"',
      "    runner: local",
      "",
    ].join(NL)
  );
  const keys = sg(dir, "config", "keys", "--json");
  assert.ok(
    json(keys).keys.some((k: { key: string }) => k.key === "checks.<name>.volumes"),
    keys.stdout
  );
  const set = sg(dir, "config", "set", "checks.coverage.volumes", "specgate-m2:/root/.m2");
  assert.equal(set.status, 0, set.stdout + set.stderr);
  assert.match(config(dir), /specgate-m2:\/root\/\.m2/);
  const before = config(dir);
  const refused = sg(dir, "config", "set", "checks.coverage.volumes", "/home/me:/data");
  assert.notEqual(refused.status, 0);
  assert.equal(config(dir), before);
});

test("REQ-947 SCN-947a: a Kotlin file is mutated", () => {
  assert.deepEqual(
    changedClasses(["src/main/java/com/shop/Order.java", "src/main/kotlin/com/shop/Cart.kt"]),
    ["com.shop.Order", "com.shop.Cart"]
  );
});

// Linux containers only (REQ-254): the check images have no Windows manifest.
const docker =
  String(
    spawnSync("docker", ["version", "--format", "{{.Server.Os}}"], {
      encoding: "utf8",
      timeout: 15000,
    }).stdout || ""
  ).trim() === "linux";

test(
  "REQ-943 SCN-943c: a Gradle change judged by the strict preset in Docker",
  { skip: docker ? false : "Docker is not running on this machine", timeout: 1800000 },
  () => {
    const dir = tmp();
    for (const f of ["build.gradle", "settings.gradle", "gradle.lockfile"]) {
      fs.copyFileSync(path.join(FIXTURE, f), path.join(dir, f));
    }
    fs.cpSync(path.join(FIXTURE, "src"), path.join(dir, "src"), { recursive: true });
    w(dir, ".gitignore", ["build/", ".gradle/", ".specgate/quality/", ""].join(NL));
    git(dir, "init", "-q", "-b", "main");
    git(dir, "config", "user.email", "t@example.com");
    git(dir, "config", "user.name", "T");
    assert.equal(sg(dir, "quality", "init", "--level", "strict").status, 0);
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "chore: base");
    const base = sg(dir, "quality", "baseline", "--json");
    assert.equal(base.status, 0, base.stdout + base.stderr);
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "chore: quality baseline");
    git(dir, "checkout", "-q", "-b", "feature");
    fs.copyFileSync(
      path.join(FIXTURE, "change", "main", "Discount.java"),
      path.join(dir, "src/main/java/com/shop/Discount.java")
    );
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "feat: discounts");

    const r = sg(dir, "quality", "run", "--json");
    assert.notEqual(r.status, 0, r.stdout + r.stderr);
    const by = Object.fromEntries(
      json(r).quality.outcomes.map((o: { name: string }) => [o.name, o])
    );
    assert.equal(by.spotbugs.ok, false, JSON.stringify(by.spotbugs));
    assert.deepEqual(
      by.spotbugs.findings.fresh.map((f: string) => f.split(" ")[0]),
      ["src/main/java/com/shop/Discount.java:5"]
    );
    assert.ok(by.mutation.measure, JSON.stringify(by.mutation));
    assert.ok(by.mutation.measure.total > 0, JSON.stringify(by.mutation.measure));
    assert.ok(
      by.mutation.measure.misses.every((m: string) => /Discount\.java/.test(m)),
      JSON.stringify(by.mutation.measure.misses)
    );
    assert.ok(by.pmd.findings, JSON.stringify(by.pmd));
  }
);

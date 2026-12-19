"use strict";

/**
 * REQ-930…REQ-932 — the quality checks' trust: only named volumes, on every
 * platform; SonarQube's credentials off the command line; its token outside
 * the project (#620).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { readQuality } = require("../../packages/core/src/domain/QualityChecks");

const madeDirs: string[] = [];
require("node:test").after(() => {
  for (const d of madeDirs) fs.rmSync(d, { recursive: true, force: true });
});

/** The problems of a file whose one check mounts `volume`. */
function problemsWith(volume: string): string[] {
  const r = readQuality({
    checks: [{ name: "c", run: "true", when: "attempt", volumes: [volume] }],
  });
  return r.errors || [];
}

test("REQ-930 SCN-930a: Windows drive paths are refused", () => {
  for (const host of ["c:/Users:/data", "C:\\x:/y", "/host:/y", "cc:/x:/y"]) {
    const errors = problemsWith(host);
    assert.ok(
      errors.some((e) => /never a host folder/.test(e)),
      `${host} should be refused: ${JSON.stringify(errors)}`
    );
  }
  for (const named of ["specgate-m2:/root/.m2", "cache:/data:ro"]) {
    assert.deepEqual(
      problemsWith(named).filter((e) => /volume/.test(e)),
      [],
      `${named} should be accepted`
    );
  }
});

test("REQ-931 SCN-931a: the helper's arguments hold no credential", () => {
  const { helperCall } = require("../../scripts/lib/sonar-local");
  const call = helperCall("POST", "http://127.0.0.1:9123/api/user_tokens/generate", "admin:admin", {
    name: "x",
  });
  assert.ok(!call.args.some((a: string) => a.includes("admin:admin")), JSON.stringify(call.args));
  assert.match(call.input, /admin:admin/);
});

test("REQ-932 SCN-932a: a token kept in the project moves out", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-home-"));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-sonar-"));
  madeDirs.push(home, dir);
  const before = process.env.HOME;
  const beforeProfile = process.env.USERPROFILE;
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    const { keptToken, tokenFile } = require("../../scripts/lib/sonar-local");
    fs.mkdirSync(path.join(dir, ".specgate"));
    fs.writeFileSync(path.join(dir, ".specgate", "sonar.local"), JSON.stringify({ token: "t-1" }));
    assert.equal(keptToken(dir), "t-1");
    assert.equal(fs.existsSync(path.join(dir, ".specgate", "sonar.local")), false);
    const file = tokenFile(dir);
    assert.ok(!path.resolve(file).startsWith(path.resolve(dir)), file);
    assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).token, "t-1");
  } finally {
    process.env.HOME = before;
    process.env.USERPROFILE = beforeProfile;
  }
});

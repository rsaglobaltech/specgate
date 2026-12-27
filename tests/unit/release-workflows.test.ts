import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// REQ-281: the publish workflows decide the dist-tag and the image tags from
// the version. The decision is a shell step; run it as the runner would.
const ROOT = path.resolve(__dirname, "..", "..", "..");
const workflow = (name: string) =>
  fs.readFileSync(path.join(ROOT, ".github", "workflows", name), "utf8");

/** The `run:` body of the step named `name`, unindented. */
function stepScript(yaml: string, name: string): string {
  const start = yaml.indexOf(`- name: ${name}`);
  assert.ok(start >= 0, `no step named ${name}`);
  const run = yaml.indexOf("run: |", start);
  const lines = yaml
    .slice(run + "run: |".length)
    .split("\n")
    .slice(1);
  const body: string[] = [];
  const indent = /^(\s*)/.exec(lines[0])![1].length;
  for (const line of lines) {
    if (line.trim() && /^(\s*)/.exec(line)![1].length < indent) break;
    body.push(line.slice(indent));
  }
  return body.join("\n");
}

/** What the step writes to GITHUB_OUTPUT for a pushed tag of this version. */
function publishSettings(file: string, version: string): Record<string, string> {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "specgate-rel-"));
  const out = path.join(dir, "out");
  fs.writeFileSync(out, "");
  const script = stepScript(workflow(file), "Set publish settings")
    // The expressions GitHub fills in before the shell runs.
    .replace(/\$\{\{ steps\.package_metadata\.outputs\.version \}\}/g, version)
    .replace(/\$\{\{ github\.event\.inputs\.[a-z_]+ \}\}/g, "");
  const run = spawnSync("bash", ["-c", script], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_EVENT_NAME: "push", GITHUB_OUTPUT: out },
  });
  assert.equal(run.status, 0, run.stderr);
  return Object.fromEntries(
    fs
      .readFileSync(out, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => l.split("=", 2) as [string, string])
  );
}

const bash = spawnSync("bash", ["-c", "true"]).status === 0;

test("REQ-281 SCN-281a: the first 1.0 release candidate", { skip: !bash && "no bash" }, () => {
  for (const file of ["publish-npm.yml", "publish-github-packages.yml"]) {
    assert.equal(publishSettings(file, "1.0.0-rc.1").dist_tag, "next", file);
  }
  const docker = workflow("publish-docker.yml");
  assert.match(
    docker,
    /type=raw,value=latest,enable=\$\{\{ !contains\(github\.ref_name, '-'\) \}\}/
  );
  assert.doesNotMatch(
    docker,
    /specgate:latest --version/,
    "the smoke test runs the version it built"
  );
});

test("REQ-281 SCN-281b: a final version", { skip: !bash && "no bash" }, () => {
  for (const file of ["publish-npm.yml", "publish-github-packages.yml"]) {
    assert.equal(publishSettings(file, "0.27.9").dist_tag, "latest", file);
  }
  const docker = workflow("publish-docker.yml");
  assert.match(docker, /type=semver,pattern=\{\{version\}\}/);
  assert.match(docker, /type=semver,pattern=\{\{major\}\}\.\{\{minor\}\}/);
});

/** One job of a workflow, from its name to the next job. */
function job(yaml: string, name: string): string {
  const start = yaml.indexOf(`\n  ${name}:\n`, yaml.indexOf("\njobs:"));
  assert.ok(start >= 0, `no job named ${name}`);
  const next = /\n {2}[\w-]+:\n/g;
  next.lastIndex = start + 4;
  return yaml.slice(start, next.exec(yaml)?.index).replace(/\n\s*#[^\n]*/g, "");
}

/** The jobs a job waits for. */
const needs = (text: string): string[] =>
  /\n {4}needs: \[?([^\]\n]+)/.exec(text)?.[1].split(", ") ?? [];

test("REQ-556 SCN-556a: the jobs that talk to npm are ready for OIDC", () => {
  const yaml = workflow("publish-npm.yml");
  for (const [name, talks] of [
    ["publish", "run: npm publish"],
    ["latest", "npm dist-tag add"],
  ]) {
    const body = job(yaml, name);
    assert.match(body, /id-token: write/, `${name}: OIDC needs id-token: write`);
    const npm = body.indexOf("npm install -g npm@^11.21.0");
    assert.ok(npm > 0, `${name}: npm 11.21.0+ is installed`);
    assert.ok(npm < body.indexOf(talks), `${name}: before it talks to npm`);
  }
  const doc = fs.readFileSync(path.join(ROOT, "docs", "release-process.md"), "utf8");
  assert.match(doc, /## Trusted publishing/);
  assert.match(doc, /Allow npm dist-tag/);
  assert.match(doc, /disallow tokens/);
});

test("REQ-556 SCN-556b: only the two steps that change npm receive the stored token", () => {
  const dir = path.join(ROOT, ".github", "workflows");
  const token = "NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}";
  for (const file of fs.readdirSync(dir))
    if (file !== "publish-npm.yml") assert.doesNotMatch(workflow(file), /NPM_TOKEN/, file);
  const yaml = workflow("publish-npm.yml");
  assert.equal(yaml.split("NPM_TOKEN").length, 3, "read twice, and named nowhere else");
  for (const [name, step, talks] of [
    ["publish", "Publish", "run: npm publish"],
    ["latest", "latest names it", "run: npm dist-tag add"],
  ]) {
    const body = job(yaml, name);
    const from = body.indexOf(`- name: ${step}\n`);
    assert.ok(from > 0, `${name}: the step ${step}`);
    const next = body.indexOf("\n      - ", from);
    const text = body.slice(from, next < 0 ? undefined : next);
    assert.ok(text.includes(talks), `${step}: it changes npm`);
    assert.ok(text.includes(token), `${step}: it receives the token`);
  }
});

test("REQ-571 SCN-571a: the version is checked against the public surface before it is published", () => {
  const yaml = workflow("publish-npm.yml");
  const job = yaml.slice(yaml.indexOf("\n  publish:"), yaml.indexOf("\n  smoke:"));
  const check = job.indexOf(
    'npm run contract:check -- --release "${{ steps.package_metadata.outputs.version }}"'
  );
  assert.ok(check > 0, "the publish job runs contract:check --release");
  assert.ok(check < job.indexOf("- name: Publish\n"), "before publishing");
  assert.ok(job.indexOf("npm run test:all") < check, "after the build the suite runs");
});

test("REQ-572 SCN-572a: the published package is installed and used, under its dist-tag", () => {
  const yaml = workflow("publish-npm.yml");
  const smoke = yaml.slice(yaml.indexOf("\n  smoke:"));
  assert.match(smoke, /needs: publish/);
  assert.match(smoke, /if: needs\.publish\.outputs\.dry_run != 'true'/);
  assert.match(smoke, /npm view "\$\{PACKAGE\}" "dist-tags\.\$\{DIST_TAG\}"/);
  assert.match(smoke, /npm install --no-audit --no-fund "\$\{PACKAGE\}@\$\{VERSION\}"/);
  assert.match(smoke, /npx --no-install specgate --version/);
  assert.match(smoke, /npx --no-install sgate --version/);
  assert.match(smoke, /npx --no-install specgate init --yes/);
  assert.match(smoke, /specgate status --json/);
  for (const out of ["name", "version", "dist_tag", "dry_run"]) {
    assert.match(yaml, new RegExp(`\\n      ${out}: \\$\\{\\{ steps\\.`), `publish exposes ${out}`);
  }
});

test("REQ-1038 SCN-1038a, SCN-572a: latest waits for the trial, and the others for latest", () => {
  const yaml = workflow("publish-npm.yml");
  const publish = job(yaml, "publish");
  // What goes to npm is never `latest`: only the job after the trial moves it.
  for (const line of publish.split("\n").filter((l) => l.includes("npm publish")))
    assert.match(line, /--tag "\$\{\{ steps\.publish_settings\.outputs\.publish_tag \}\}"/);
  assert.match(job(yaml, "smoke"), /DIST_TAG: \$\{\{ needs\.publish\.outputs\.publish_tag \}\}/);
  const latest = job(yaml, "latest");
  assert.deepEqual(needs(latest), ["publish", "smoke"]);
  assert.match(latest, /npm dist-tag add "\$\{PACKAGE\}@\$\{VERSION\}" latest/);
  assert.equal(yaml.split("npm dist-tag add").length, 2, "nothing else moves a tag");
  for (const [name, file] of [
    ["github-packages", "publish-github-packages.yml"],
    ["docker", "publish-docker.yml"],
  ]) {
    const body = job(yaml, name);
    assert.ok(body.includes(`uses: ./.github/workflows/${file}`), name);
    assert.deepEqual(needs(body), ["publish", "smoke", "latest"], name);
    // On its own it would publish beside npm, not after it.
    const own = workflow(file);
    assert.doesNotMatch(own.slice(0, own.indexOf("\njobs:")), /\n {2}push:/, `${file}: no tag`);
    assert.match(own, /\n {2}workflow_call:/, file);
  }
});

/** Whether GitHub starts a job, for how the ones before it ended. */
function starts(
  name: string,
  results: { smoke: string; latest: string },
  version: string,
  event = "push"
): boolean {
  const cond = /\n {4}if: >-\n((?: {6}[^\n]+\n)+)/.exec(job(workflow("publish-npm.yml"), name));
  assert.ok(cond, `${name} has a condition`);
  const expr = cond[1]
    .replace(/\n/g, " ")
    .replace(/needs\.(\w+)\.result/g, (_, j: "smoke" | "latest") => `"${results[j]}"`)
    .replace(/needs\.publish\.outputs\.dist_tag/g, `"${version.includes("-") ? "next" : "latest"}"`)
    .replace(/github\.event_name/g, `"${event}"`)
    .replace(/!cancelled\(\)/g, "true");
  assert.match(expr, /^[\s"'\w()=!&|]+$/, "only what this reads");
  return new Function(`return ${expr}`)();
}

test("REQ-1038 SCN-1038a, SCN-1038b, SCN-1038c: what starts after each ending", () => {
  for (const name of ["github-packages", "docker"]) {
    assert.equal(starts(name, { smoke: "success", latest: "success" }, "1.13.0"), true);
    // The trial failed; npm refused the publish; `latest` could not be moved.
    assert.equal(starts(name, { smoke: "failure", latest: "skipped" }, "1.13.0"), false);
    assert.equal(starts(name, { smoke: "skipped", latest: "skipped" }, "1.13.0"), false);
    assert.equal(starts(name, { smoke: "success", latest: "failure" }, "1.13.0"), false);
    assert.equal(starts(name, { smoke: "success", latest: "skipped" }, "1.13.0"), false);
    // A candidate moves no `latest`, and still goes out after its trial.
    assert.equal(starts(name, { smoke: "success", latest: "skipped" }, "1.13.0-rc.1"), true);
    assert.equal(starts(name, { smoke: "failure", latest: "skipped" }, "1.13.0-rc.1"), false);
    // By hand, each one is published from its own workflow.
    assert.equal(
      starts(name, { smoke: "success", latest: "success" }, "1.13.0", "workflow_dispatch"),
      false
    );
  }
  const latest = job(workflow("publish-npm.yml"), "latest");
  assert.match(
    latest,
    /if: needs\.publish\.outputs\.dry_run != 'true' && needs\.publish\.outputs\.dist_tag == 'latest'/
  );
});

test(
  "REQ-1038 SCN-1038c: a final version goes out as next, a candidate too",
  { skip: !bash && "no bash" },
  () => {
    assert.equal(publishSettings("publish-npm.yml", "1.13.0").publish_tag, "next");
    const candidate = publishSettings("publish-npm.yml", "1.13.0-rc.1");
    assert.equal(candidate.publish_tag, "next");
    assert.notEqual(candidate.dist_tag, "latest");
  }
);

test("REQ-1038: a release runs the tests once, before anything is published", () => {
  const npm = job(workflow("publish-npm.yml"), "publish");
  assert.ok(npm.indexOf("npm run test:all") < npm.indexOf("run: npm publish"));
  const packages = workflow("publish-github-packages.yml");
  const step = packages.slice(packages.indexOf("- name: Run test suite"));
  assert.match(
    step.slice(0, step.indexOf("run:")),
    /if: github\.event_name == 'workflow_dispatch'/,
    "alone, by hand; not again after npm"
  );
});

test("REQ-571: the publish jobs run the suite with the heap CI gives it, and can publish a candidate by hand", () => {
  for (const file of ["publish-npm.yml", "publish-github-packages.yml"]) {
    const yaml = workflow(file);
    const step = yaml.slice(yaml.indexOf("- name: Run test suite"));
    const body = step.slice(0, step.indexOf("\n      - name:", 10));
    assert.match(body, /NODE_OPTIONS: --max-old-space-size=6144/, `${file}: the suite's heap`);
    assert.match(yaml, /options:\n\s+- beta\n\s+- next\n\s+- latest/, `${file}: next by hand`);
  }
});

// ── Rolling back by hand ──────────────────────────────────────────────────────

const PACKAGE_NAME: string = JSON.parse(
  fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
).name;

/** The version check of rollback-release.yml, with an npm that knows 1.10.0 and 1.11.0. */
function rollbackCheck(good: string, bad: string) {
  const script = stepScript(
    workflow("rollback-release.yml"),
    "The versions are real, final and different"
  );
  const npm =
    'npm() { case "$2" in "$PACKAGE@1.10.0"|"$PACKAGE@1.11.0") echo ok;; *) return 1;; esac; }\n';
  return spawnSync("bash", ["-e", "-c", npm + script], {
    encoding: "utf8",
    env: { ...process.env, PACKAGE: PACKAGE_NAME, GOOD: good, BAD: bad },
  });
}

test(
  "rolling back takes two published, final, different versions",
  { skip: process.platform === "win32" },
  () => {
    const ok = rollbackCheck("1.10.0", "1.11.0");
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(rollbackCheck("1.10.0", "1.10.0").stderr, /nothing to roll back/);
    assert.match(rollbackCheck("1.10.0", "1.12.0").stderr, /1\.12\.0 is not on npm/);
    for (const wrong of ["v1.10.0", "1.11.0-rc.1", "latest", "1.10.0; echo hi"])
      assert.match(rollbackCheck(wrong, "1.11.0").stderr, /is not a final version/, wrong);
  }
);

test("rolling back is a dry run unless said, checks first, and never puts an input in a script", () => {
  const yaml = workflow("rollback-release.yml");
  assert.match(yaml, /dry_run:\n[^\n]+\n\s+required: true\n\s+default: true/);
  for (const job of ["github"]) {
    const body = yaml.slice(yaml.indexOf(`\n  ${job}:\n`));
    assert.match(
      body,
      /^\n {2}\w+:\n[^\n]+\n {4}needs: check\n {4}if: \$\{\{ !inputs\.dry_run \}\}/,
      job
    );
  }
  for (const line of yaml.split("\n").filter((l) => l.includes("${{ inputs.")))
    assert.match(
      line,
      /^\s+[A-Z_]+: \$\{\{ inputs\.\w+ \}\}$/,
      "an input reaches a script as a variable"
    );
});

test("rolling back names the package as it is published", () => {
  const yaml = workflow("rollback-release.yml");
  assert.ok(yaml.includes(`\n  PACKAGE: '${PACKAGE_NAME}'\n`), `PACKAGE is ${PACKAGE_NAME}`);
  for (const line of yaml
    .split("\n")
    .filter((l) => /\bnpm (view|install|dist-tag|deprecate)\b/.test(l)))
    assert.match(line, /\$\{?PACKAGE\b|@\$\{OWNER\}\/specgate/, line.trim());
});

/** The step of the rollback that looks at npm, with an npm whose `latest` is this one. */
function rollbackNpm(latest: string, dryRun: boolean, reason = "It doesn't start.") {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "specgate-back-"));
  const summary = path.join(dir, "summary");
  const script = stepScript(workflow("rollback-release.yml"), "npm gives the good version");
  const run = spawnSync("bash", ["-e", "-c", `npm() { echo ${latest}; }\n${script}`], {
    encoding: "utf8",
    env: {
      ...process.env,
      PACKAGE: PACKAGE_NAME,
      GOOD: "1.12.0",
      BAD: "1.12.1",
      REASON: reason,
      DRY_RUN: String(dryRun),
      GITHUB_STEP_SUMMARY: summary,
    },
  });
  const text = fs.readFileSync(summary, "utf8");
  fs.rmSync(dir, { recursive: true, force: true });
  return { status: run.status, stderr: run.stderr, summary: text };
}

/** What a shell passes to npm for the commands the owner copies. */
function copied(text: string): string[][] {
  const commands = text.split("\n").filter((l) => l.trim().startsWith("npm "));
  return commands.map((c) => {
    const r = spawnSync("bash", ["-c", `npm() { printf '%s\\n' "$@"; }\n${c}`], {
      encoding: "utf8",
    });
    return r.stdout.trimEnd().split("\n");
  });
}

const BY_HAND = [
  ["dist-tag", "add", `${PACKAGE_NAME}@1.12.0`, "latest"],
  ["deprecate", `${PACKAGE_NAME}@1.12.1`, "It doesn't start. Use 1.12.0."],
];

test(
  "REQ-1039 SCN-1039a: a dry run writes what the owner runs",
  { skip: process.platform === "win32" },
  () => {
    const r = rollbackNpm("1.12.1", true);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(copied(r.summary), BY_HAND);
  }
);

test(
  "REQ-1039 SCN-1039b: nothing else changes until npm gives the good version",
  { skip: process.platform === "win32" },
  () => {
    const r = rollbackNpm("1.12.1", false);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /latest is 1\.12\.1, not 1\.12\.0/);
    assert.deepEqual(copied(r.stderr), BY_HAND);
    assert.equal(rollbackNpm("1.12.0", false).status, 0);
    // The step is in the job the changes wait for, and no step changes npm.
    const yaml = workflow("rollback-release.yml");
    assert.ok(job(yaml, "check").includes("- name: npm gives the good version"));
    assert.deepEqual(needs(job(yaml, "github")), ["check"]);
    const doc = fs.readFileSync(path.join(ROOT, "docs", "rolling-back.md"), "utf8");
    assert.match(doc, /npm dist-tag add/);
    assert.match(doc, /npm deprecate/);
  }
);

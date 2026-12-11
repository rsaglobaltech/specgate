/**
 * approval-github-review (issue #574): under `approval: { via: github_review }`
 * the approval of a change counts in a pull request's CI only once a listed
 * approver approved the pull request on GitHub. GitHub is a server on
 * 127.0.0.1 here (`GITHUB_API_URL`): no test reaches the network.
 */
import test from "node:test";
import assert from "node:assert/strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawnSync, execFile } = require("node:child_process");

const ROOT_DIR = path.resolve(
  __dirname.split(/[\\/]tests(?:[\\/]|$)/)[0].replace(/[\\/]dist$/, "")
);
const CLI = path.join(ROOT_DIR, "bin", "specgate.js");
const { parseGatePolicy } = require(path.join(ROOT_DIR, "dist", "scripts", "lib", "gate-policy"));

const made: string[] = [];
test.after(() => {
  for (const d of made)
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const POLICY = "preset: standard\napproval: { via: github_review, approvers: [ana, luis] }\n";

/** The environment of the test run, without what CI or a person's shell says of GitHub. */
function cleanEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (/^(GITHUB_|GH_|CI$|SPECGATE_BASE$)/.test(k) || v === undefined) continue;
    env[k] = v;
  }
  return { ...env, NO_COLOR: "1", SPECGATE_ASSUME_TTY: "1" };
}

/** A project on main, adopted and committed; its work goes on the branch `work`. */
function project(policy = POLICY) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "specgate-approval-review-")));
  made.push(dir);
  const git = (...a: string[]) => {
    const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@t");
  git("config", "user.name", "t");
  const adopted = spawnSync(process.execPath, [CLI, "adopt", "--no-ci", "--project-dir", dir], {
    cwd: dir,
    encoding: "utf8",
    env: cleanEnv(),
  });
  assert.equal(adopted.status, 0, adopted.stdout + adopted.stderr);
  fs.mkdirSync(path.join(dir, ".specgate"), { recursive: true });
  if (policy) fs.writeFileSync(path.join(dir, ".specgate", "gate.yaml"), policy);
  git("add", "-A");
  git("commit", "-qm", "main");
  git("checkout", "-qb", "work");
  return { dir, git };
}

/** The open change export-csv, approved: its approvals and the line change.yaml keeps. */
function approve(dir: string, id = "export-csv") {
  const folder = path.join(dir, "docs", "specs", "changes", id);
  const made = spawnSync(process.execPath, [CLI, "change", "new", id, "--kind", "enhancement"], {
    cwd: dir,
    encoding: "utf8",
    env: cleanEnv(),
  });
  assert.equal(made.status, 0, made.stdout + made.stderr);
  fs.appendFileSync(path.join(folder, "change.yaml"), "approved: 2026-12-10\n");
  fs.writeFileSync(
    path.join(folder, "approvals.json"),
    '[{"layer":"design","by":{"name":"A","email":"a@a"},"role":"architect","hash":"sha256:x","at":"2026-12-10"}]\n'
  );
}

function archive(p: { dir: string; git: (...a: string[]) => void }, id = "export-csv") {
  fs.mkdirSync(path.join(p.dir, "docs", "specs", "changes", "archive"), { recursive: true });
  p.git(
    "mv",
    path.join("docs", "specs", "changes", id),
    path.join("docs", "specs", "changes", "archive", `2026-12-10-${id}`)
  );
}

interface Review {
  user: { login: string };
  state: string;
}

/** GitHub, answering the reviews of pull request 7 of acme/shop; every call it got. */
async function github(
  reviews: Review[],
  status = 200
): Promise<{ url: string; calls: string[]; close: () => Promise<void> }> {
  const calls: string[] = [];
  const server = http.createServer(
    (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => {
      calls.push(`${req.method} ${req.url} ${req.headers.authorization || ""}`);
      if (status !== 200) {
        res.writeHead(status, { "content-type": "application/json" });
        res.end('{"message":"Resource not accessible by integration"}');
        return;
      }
      const page = Number(new URL(req.url || "/", "http://x").searchParams.get("page") || "1");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        req.url?.startsWith("/repos/acme/shop/pulls/7/reviews") && page === 1
          ? JSON.stringify(reviews)
          : "[]"
      );
    }
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    calls,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

/** CI of pull request 7: the event GitHub Actions writes, and what it sets. */
function inPullRequest(dir: string, api: string, token: string | null = "t0ken") {
  const event = path.join(dir, "..", `${path.basename(dir)}-event.json`);
  made.push(event);
  fs.writeFileSync(
    event,
    JSON.stringify({ number: 7, pull_request: { number: 7, base: { ref: "main" } } })
  );
  return {
    GITHUB_ACTIONS: "true",
    CI: "true",
    GITHUB_EVENT_NAME: "pull_request",
    GITHUB_EVENT_PATH: event,
    GITHUB_REPOSITORY: "acme/shop",
    GITHUB_API_URL: api,
    ...(token ? { GITHUB_TOKEN: token } : {}),
  };
}

/** `specgate check --base main --json`, run without blocking the fake GitHub. */
function check(
  dir: string,
  extra: Record<string, string> = {}
): Promise<{
  status: number;
  codes: string[];
  out: string;
  findings: Array<Record<string, string>>;
}> {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [CLI, "check", "--base", "main", "--json"],
      { cwd: dir, encoding: "utf8", env: { ...cleanEnv(), ...extra }, maxBuffer: 64 * 1024 * 1024 },
      (err: { code?: number } | null, stdout: string, stderr: string) => {
        let doc: { status?: unknown[]; stages?: Array<{ findings: unknown[] }> } = {};
        try {
          doc = JSON.parse(stdout);
        } catch {
          assert.fail(`not JSON: ${stdout}\n${stderr}`);
        }
        const findings = [
          ...(doc.status || []),
          ...(doc.stages || []).flatMap((s) => s.findings),
        ] as Array<Record<string, string>>;
        resolve({
          status: err ? (typeof err.code === "number" ? err.code : 1) : 0,
          codes: findings.map((f) => f.code),
          out: stdout + stderr,
          findings,
        });
      }
    );
  });
}

const said = (r: { findings: Array<Record<string, string>> }, code: string) =>
  r.findings
    .filter((f) => f.code === code)
    .map((f) => `${f.message} ${f.fix || ""}`)
    .join("\n");

// ── REQ-880 ─────────────────────────────────────────────────────────────

test("REQ-880 SCN-880a: written on one line, or as a block, the policy reads", () => {
  const flow = parseGatePolicy(POLICY);
  assert.deepEqual(flow.problems, []);
  assert.deepEqual(flow.approval, { via: "github_review", approvers: ["ana", "luis"] });
  const block = parseGatePolicy(
    "preset: standard\napproval:\n  via: github_review\n  approvers:\n    - ana\n    - luis\n"
  );
  assert.deepEqual(block.problems, []);
  assert.deepEqual(block.approval, { via: "github_review", approvers: ["ana", "luis"] });
  assert.equal(parseGatePolicy("preset: standard\n").approval, undefined);

  const p = project();
  const r = spawnSync(process.execPath, [CLI, "validate", ".", "--strict"], {
    cwd: p.dir,
    encoding: "utf8",
    env: cleanEnv(),
  });
  assert.doesNotMatch(r.stdout + r.stderr, /gate_policy_invalid/);
});

test("REQ-880 SCN-880b: a policy that cannot be read fails validate --strict", () => {
  const bad = parseGatePolicy("approval:\n  via: signature\n  approvers: []\n");
  const said = bad.problems.map((x: { message: string }) => x.message).join("\n");
  assert.match(said, /signature/);
  assert.match(said, /approvers/);

  const p = project("preset: standard\napproval:\n  via: signature\n  approvers: []\n");
  const r = spawnSync(process.execPath, [CLI, "validate", ".", "--strict", "--json"], {
    cwd: p.dir,
    encoding: "utf8",
    env: cleanEnv(),
  });
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout + r.stderr, /gate_policy_invalid/);
  assert.match(r.stdout + r.stderr, /signature/);
  assert.match(r.stdout + r.stderr, /approvers/);
});

test("REQ-880 SCN-880c: without the policy, no review is read and none is spoken of", async () => {
  const p = project("preset: standard\n");
  approve(p.dir);
  p.git("add", "-A");
  p.git("commit", "-qm", "approve");
  const gh = await github([]);
  try {
    const r = await check(p.dir, inPullRequest(p.dir, gh.url));
    assert.equal(gh.calls.length, 0, gh.calls.join("\n"));
    assert.ok(!r.codes.some((c) => c.startsWith("approval_review")), r.out);
  } finally {
    await gh.close();
  }
});

// ── REQ-881 ─────────────────────────────────────────────────────────────

test("REQ-881 SCN-881a: a change approved on the branch is carried", async () => {
  const p = project();
  approve(p.dir);
  p.git("add", "-A");
  p.git("commit", "-qm", "approve");
  const r = await check(p.dir);
  assert.ok(r.codes.includes("approval_review_not_checked"), r.out);
  assert.match(said(r, "approval_review_not_checked"), /export-csv/);
});

test("REQ-881 SCN-881b: approved on the base and only archived on the branch, nothing is asked", async () => {
  const p = project();
  p.git("checkout", "-q", "main");
  approve(p.dir);
  p.git("add", "-A");
  p.git("commit", "-qm", "approved on main");
  p.git("checkout", "-q", "work");
  p.git("merge", "-q", "main");
  archive(p);
  p.git("commit", "-qm", "archived");
  const r = await check(p.dir);
  assert.ok(!r.codes.some((c) => c.startsWith("approval_review")), r.out);
});

test("REQ-881 SCN-881c: approved and archived on the branch, it is carried", async () => {
  const p = project();
  approve(p.dir);
  p.git("add", "-A");
  p.git("commit", "-qm", "approve");
  archive(p);
  p.git("commit", "-qm", "archived");
  const r = await check(p.dir);
  assert.ok(r.codes.includes("approval_review_not_checked"), r.out);
  assert.match(said(r, "approval_review_not_checked"), /export-csv/);
});

// ── REQ-882 ─────────────────────────────────────────────────────────────

async function approvedBranch() {
  const p = project();
  approve(p.dir);
  p.git("add", "-A");
  p.git("commit", "-qm", "approve");
  return p;
}

test("REQ-882 SCN-882a: no review by an approver fails the gate, naming the change and who may approve", async () => {
  const p = await approvedBranch();
  const gh = await github([]);
  try {
    const r = await check(p.dir, inPullRequest(p.dir, gh.url));
    assert.notEqual(r.status, 0, r.out);
    assert.ok(r.codes.includes("approval_review_missing"), r.out);
    const text = said(r, "approval_review_missing");
    assert.match(text, /export-csv/);
    assert.match(text, /pull request #7/);
    assert.match(text, /ana/);
    assert.match(text, /luis/);
    assert.ok(gh.calls.some((c) => /^GET \/repos\/acme\/shop\/pulls\/7\/reviews/.test(c)));
    assert.ok(
      gh.calls.every((c) => /Bearer t0ken$/.test(c)),
      gh.calls.join("\n")
    );
  } finally {
    await gh.close();
  }
});

test("REQ-882 SCN-882b: an approving review by a listed approver passes", async () => {
  const p = await approvedBranch();
  const gh = await github([
    { user: { login: "mallory" }, state: "COMMENTED" },
    { user: { login: "Ana" }, state: "APPROVED" },
    { user: { login: "Ana" }, state: "COMMENTED" },
  ]);
  try {
    const r = await check(p.dir, inPullRequest(p.dir, gh.url));
    assert.ok(!r.codes.some((c) => c.startsWith("approval_review")), r.out);
    assert.equal(r.status, 0, r.out);
  } finally {
    await gh.close();
  }
});

test("REQ-882 SCN-882c: approved by someone not listed, or taken back, still fails", async () => {
  const p = await approvedBranch();
  const gh = await github([
    { user: { login: "mallory" }, state: "APPROVED" },
    { user: { login: "luis" }, state: "APPROVED" },
    { user: { login: "luis" }, state: "CHANGES_REQUESTED" },
  ]);
  try {
    const r = await check(p.dir, inPullRequest(p.dir, gh.url));
    assert.notEqual(r.status, 0, r.out);
    assert.ok(r.codes.includes("approval_review_missing"), r.out);
    assert.match(said(r, "approval_review_missing"), /export-csv/);
  } finally {
    await gh.close();
  }
});

// ── REQ-883 ─────────────────────────────────────────────────────────────

test("REQ-883 SCN-883a: inside a pull request with no token, the gate fails saying so", async () => {
  const p = await approvedBranch();
  const gh = await github([]);
  try {
    const r = await check(p.dir, inPullRequest(p.dir, gh.url, null));
    assert.notEqual(r.status, 0, r.out);
    assert.ok(r.codes.includes("approval_review_unavailable"), r.out);
    assert.match(said(r, "approval_review_unavailable"), /GITHUB_TOKEN/);
    assert.equal(gh.calls.length, 0);
  } finally {
    await gh.close();
  }
});

test("REQ-883 SCN-883b: GitHub refuses, and the gate fails naming the answer", async () => {
  const p = await approvedBranch();
  const gh = await github([], 403);
  try {
    const r = await check(p.dir, inPullRequest(p.dir, gh.url));
    assert.notEqual(r.status, 0, r.out);
    assert.ok(r.codes.includes("approval_review_unavailable"), r.out);
    assert.match(said(r, "approval_review_unavailable"), /403/);
  } finally {
    await gh.close();
  }
});

test("REQ-883 SCN-883c: with no pull request, a warning, and the gate passes", async () => {
  const p = await approvedBranch();
  const r = await check(p.dir);
  assert.equal(r.status, 0, r.out);
  assert.ok(r.codes.includes("approval_review_not_checked"), r.out);
  const text = said(r, "approval_review_not_checked");
  assert.match(text, /export-csv/);
  assert.match(text, /pull request/);
});

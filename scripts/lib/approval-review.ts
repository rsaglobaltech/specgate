/**
 * approval-github-review (issue #574): the approval of a change, checked in a
 * pull request's CI against the people who may give it.
 *
 * `approval: { via: github_review, approvers: [ana, luis] }` in
 * `.specgate/gate.yaml` asks that every change the branch approves be carried
 * by a pull request that a listed approver approved on GitHub. The agent can
 * write `approvals.json`; it cannot review with the person's account.
 *
 *   REQ-881  which changes the branch approves, against the merge base
 *   REQ-882  the pull request's reviews, read from GitHub
 *   REQ-883  what is said when they cannot be read
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import type { FetchLike } from "../alm/port";
import { assertSecureUrl } from "../alm/providers/http-client";
import { error, warning, type Diagnostic } from "./diagnostics";
import type { ApprovalPolicy } from "./gate-policy";

const CHANGES = path.join("docs", "specs", "changes");

function read(file: string): string {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function dirs(dir: string): string[] {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

/** A change's approval as its files say it: `approvals.json`, else the `approved:` line. */
function approvalOf(approvals: string, changeYaml: string): string {
  const records = approvals.trim();
  if (records && records !== "[]") return records;
  return (/^approved:\s*\S+.*$/m.exec(changeYaml) || [""])[0].trim();
}

/** `2026-12-10-export-csv` → `export-csv`. */
const archivedId = (folder: string) => folder.replace(/^\d{4}-\d{2}-\d{2}-/, "");

/**
 * REQ-881: the changes the branch approves — open, or archived in a folder the
 * base does not have — whose approval is not the one the merge base holds.
 * With no base to read, every open change with an approval.
 */
export function carriedApprovals(projectDir: string, base: string | null): string[] {
  const here = new Map<string, string>();
  const open = path.join(projectDir, CHANGES);
  for (const id of dirs(open)) {
    if (id === "archive") continue;
    const a = approvalOf(
      read(path.join(open, id, "approvals.json")),
      read(path.join(open, id, "change.yaml"))
    );
    if (a) here.set(id, a);
  }
  const git = (args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const met = base ? git(["merge-base", "HEAD", base]) : null;
  if (!met || met.status !== 0) return [...here.keys()];
  const at = met.stdout.trim();
  const prefix = git(["rev-parse", "--show-prefix"]).stdout.trim();
  const listed = git(["ls-tree", "-r", "--name-only", at, "--", CHANGES.split(path.sep).join("/")]);
  if (listed.status !== 0) return [...here.keys()];
  const show = (rel: string) => {
    const r = git(["show", `${at}:${prefix}${rel}`]);
    return r.status === 0 ? r.stdout : "";
  };
  // At the base: each change's approval, by id, wherever it lies; and its archive folders.
  const files = listed.stdout.split("\n").filter(Boolean);
  const thereFolders = new Set<string>();
  const there = new Map<string, string>();
  const folders = new Set<string>();
  for (const f of files) {
    const m = /^docs\/specs\/changes\/((?:archive\/)?[^/]+)\/(approvals\.json|change\.yaml)$/.exec(
      f
    );
    if (m) folders.add(m[1]);
    const a = /^docs\/specs\/changes\/archive\/([^/]+)\//.exec(f);
    if (a) thereFolders.add(a[1]);
  }
  for (const folder of folders) {
    const id = folder.startsWith("archive/") ? archivedId(folder.slice(8)) : folder;
    const at0 = `docs/specs/changes/${folder}`;
    const a = approvalOf(show(`${at0}/approvals.json`), show(`${at0}/change.yaml`));
    if (a && !there.has(id)) there.set(id, a);
    else if (a && !folder.startsWith("archive/")) there.set(id, a);
  }
  // Here: archived on the branch, in a folder the base does not have.
  const archive = path.join(open, "archive");
  for (const folder of dirs(archive)) {
    if (thereFolders.has(folder)) continue;
    const id = archivedId(folder);
    const a = approvalOf(
      read(path.join(archive, folder, "approvals.json")),
      read(path.join(archive, folder, "change.yaml"))
    );
    if (a && !here.has(id)) here.set(id, a);
  }
  return [...here.entries()].filter(([id, a]) => there.get(id) !== a).map(([id]) => id);
}

export type PullRequestContext =
  | { state: "none"; reason: string }
  | { state: "incomplete"; number: number; reason: string }
  | {
      state: "ready";
      number: number;
      repo: string;
      apiUrl: string;
      token: string;
      baseRef: string | null;
    };

/** The pull request CI runs for, as GitHub Actions says it (REQ-883). */
export function pullRequestContext(env: NodeJS.ProcessEnv = process.env): PullRequestContext {
  let number = 0;
  let baseRef: string | null = null;
  let repo = env.GITHUB_REPOSITORY || "";
  const eventFile = env.GITHUB_EVENT_PATH || "";
  if (eventFile) {
    try {
      const event = JSON.parse(fs.readFileSync(eventFile, "utf8"));
      const pr = event && event.pull_request;
      if (pr && Number.isInteger(Number(pr.number))) number = Number(pr.number);
      if (pr && pr.base && typeof pr.base.ref === "string") baseRef = pr.base.ref;
      if (!repo && event?.repository?.full_name) repo = String(event.repository.full_name);
    } catch {
      /* an event that cannot be read names no pull request; GITHUB_REF may */
    }
  }
  if (!number) {
    const m = /^refs\/pull\/(\d+)\//.exec(env.GITHUB_REF || "");
    if (m) number = Number(m[1]);
  }
  if (!baseRef && env.GITHUB_BASE_REF) baseRef = env.GITHUB_BASE_REF;
  if (!number) {
    return {
      state: "none",
      reason: eventFile
        ? `this run is for ${env.GITHUB_EVENT_NAME || "an event"}, not a pull request`
        : "no pull request here (GITHUB_EVENT_PATH names none)",
    };
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return {
      state: "incomplete",
      number,
      reason: "GITHUB_REPOSITORY does not name the repository",
    };
  }
  const token = env.GITHUB_TOKEN || env.GH_TOKEN || "";
  if (!token) {
    return { state: "incomplete", number, reason: "no GITHUB_TOKEN was given to read its reviews" };
  }
  const apiUrl = (env.GITHUB_API_URL || "https://api.github.com").replace(/\/$/, "");
  try {
    assertSecureUrl(apiUrl, "GITHUB_API_URL");
  } catch (e) {
    return { state: "incomplete", number, reason: (e as Error).message.split("\n")[0] };
  }
  return { state: "ready", number, repo, apiUrl, token, baseRef };
}

/**
 * REQ-882: the logins (lower-cased) whose last review that decides — approves,
 * requests changes, or is dismissed — approves the pull request. A comment
 * decides nothing.
 */
export async function approvingReviewers(
  pr: { repo: string; number: number; apiUrl: string; token: string },
  fetchImpl: FetchLike = (globalThis as { fetch: FetchLike }).fetch
): Promise<string[]> {
  const last = new Map<string, string>();
  for (let page = 1; page <= 20; page += 1) {
    const url = `${pr.apiUrl}/repos/${pr.repo}/pulls/${pr.number}/reviews?per_page=100&page=${page}`;
    const res = await fetchImpl(url, {
      method: "GET",
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${pr.token}`,
        "user-agent": "specgate",
        "x-github-api-version": "2022-11-28",
      },
    });
    if (!res.ok)
      throw new Error(
        `GitHub answered ${res.status} for the reviews of pull request #${pr.number}`
      );
    const body = (await res.json()) as Array<{ user?: { login?: string }; state?: string }>;
    if (!Array.isArray(body)) throw new Error("GitHub's answer is not a list of reviews");
    for (const r of body) {
      const login = String(r?.user?.login || "").toLowerCase();
      const state = String(r?.state || "");
      if (login && ["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(state)) {
        last.set(login, state);
      }
    }
    if (body.length < 100) break;
  }
  return [...last.entries()].filter(([, s]) => s === "APPROVED").map(([l]) => l);
}

const listOf = (names: readonly string[]) =>
  names.length <= 1
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;

/**
 * What `check` says of the approvals under `approval: { via: github_review }`:
 * nothing when the branch approves no change; else, inside a pull request, a
 * missing review per change (REQ-882) or reviews that could not be read
 * (REQ-883); outside one, a warning that they were not checked.
 */
export async function approvalReviewFindings(
  projectDir: string,
  policy: ApprovalPolicy,
  base: string | null,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl?: FetchLike
): Promise<Diagnostic[]> {
  const pr = pullRequestContext(env);
  const eventBase =
    pr.state === "ready" && pr.baseRef && verifies(projectDir, `origin/${pr.baseRef}`)
      ? `origin/${pr.baseRef}`
      : null;
  const changes = carriedApprovals(projectDir, base || eventBase);
  if (changes.length === 0) return [];
  const who = listOf(policy.approvers);
  const named = changes.map((c) => `'${c}'`).join(", ");
  if (pr.state === "none") {
    return [
      warning(
        "approval_review_not_checked",
        `The approval of ${named} was not checked against a review: ${pr.reason}. .specgate/gate.yaml asks that ${who} approve the pull request that carries it; the pull request's CI checks it.`,
        {
          target: changes[0],
          fix: "Run `specgate check` in the CI of the pull request (on: pull_request), where GITHUB_EVENT_PATH names it.",
        }
      ),
    ];
  }
  const tokenFix =
    "Give the job a token that may read pull requests: `env: GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` with `permissions: pull-requests: read`.";
  if (pr.state === "incomplete") {
    return [
      error(
        "approval_review_unavailable",
        `The approval of ${named} could not be checked against pull request #${pr.number}: ${pr.reason}.`,
        { target: changes[0], fix: tokenFix }
      ),
    ];
  }
  let approving: string[];
  try {
    approving = await approvingReviewers(pr, fetchImpl);
  } catch (e) {
    return [
      error(
        "approval_review_unavailable",
        `The approval of ${named} could not be checked against pull request #${pr.number}: ${(e as Error).message}.`,
        { target: changes[0], fix: tokenFix }
      ),
    ];
  }
  const allowed = new Set(policy.approvers.map((a) => a.toLowerCase()));
  if (approving.some((l) => allowed.has(l))) return [];
  return changes.map((c) =>
    error(
      "approval_review_missing",
      `Change '${c}' is approved on this branch, but no approver has approved pull request #${pr.number} on GitHub: ${who} may.`,
      {
        target: c,
        fix: `Ask ${who} to review pull request #${pr.number} and approve it on GitHub, then run the checks again.`,
      }
    )
  );
}

function verifies(projectDir: string, ref: string): boolean {
  return (
    spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], {
      cwd: projectDir,
      encoding: "utf8",
    }).status === 0
  );
}

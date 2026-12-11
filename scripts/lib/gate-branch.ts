/**
 * Which branch the gate judges, for the policy of `branches:` in
 * `.specgate/gate.yaml` (REQ-890, issue #546).
 *
 * A pull request's gate guards what enters its target, so in GitHub Actions
 * the branch a pull request merges into (`GITHUB_BASE_REF`, set only on
 * `pull_request` events) wins — its `GITHUB_REF_NAME` is `<n>/merge`, which
 * names no branch. Then the branch the run is on (`GITHUB_REF_NAME`), then
 * the branch git has checked out.
 */

import { spawnSync } from "node:child_process";

export interface GateBranch {
  readonly name: string;
  readonly from: "GITHUB_BASE_REF" | "GITHUB_REF_NAME" | "git";
}

/** The branch the gate judges here, and where it was read; null when none can be told. */
export function gateBranch(
  projectDir: string,
  env: Record<string, string | undefined> = process.env
): GateBranch | null {
  const base = (env.GITHUB_BASE_REF || "").trim();
  if (base) return { name: base, from: "GITHUB_BASE_REF" };
  const ref = (env.GITHUB_REF_NAME || "").trim();
  if (ref) return { name: ref, from: "GITHUB_REF_NAME" };
  // symbolic-ref names the branch before its first commit too; detached, it fails.
  const r = spawnSync("git", ["symbolic-ref", "--quiet", "--short", "HEAD"], {
    cwd: projectDir,
    encoding: "utf8",
  });
  const name = r.status === 0 ? (r.stdout || "").trim() : "";
  return name ? { name, from: "git" } : null;
}

/** Whether a branch name matches a `branches:` key: `*` within a segment, `**` across them. */
export function branchMatches(pattern: string, name: string): boolean {
  const source = pattern
    .split("**")
    .map((part) =>
      part
        .split("*")
        .map((lit) => lit.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join("[^/]*")
    )
    .join(".*");
  return new RegExp(`^${source}$`).test(name);
}

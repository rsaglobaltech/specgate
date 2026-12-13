/**
 * The adapter of `BaseBranch` (REQ-920…REQ-922): asks git which candidate
 * exists and shares history with HEAD. Every command that compares with a
 * base goes through `resolveBaseBranch`.
 */

import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  baseCandidates,
  ciBranch,
  isBaseBranch,
  type BaseSource,
} from "../../packages/core/src/domain/BaseBranch";
import { assertSafeGitRef } from "../../packages/core/src/domain/GitSafety";

export interface BaseResolution {
  /** The ref measured against — `develop`, `origin/develop`, a commit — or null. */
  ref: string | null;
  /** The commit where HEAD and the base last met; "" with no base. */
  commit: string;
  source: BaseSource | null;
  /** Why there is no base, for the person; "" when there is one. */
  reason: string;
  /** REQ-956: HEAD is the base branch itself — nothing to compare with, not an unknown base. */
  onBase?: boolean;
}

function git(dir: string, args: string[]) {
  return spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
}

const exists = (dir: string, ref: string) =>
  git(dir, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).status === 0;

/** `pr: base:` from `alm.config.yaml`, as written; null when absent or unsafe. */
export function almPrBase(dir: string): string | null {
  let yaml: string;
  try {
    yaml = fs.readFileSync(path.join(dir, "alm.config.yaml"), "utf8");
  } catch {
    return null;
  }
  const block = /^pr:\s*\n((?:[ \t]+.*\n?)*)/m.exec(yaml)?.[1] ?? "";
  const base = /^[ \t]+base:[ \t]*["']?([^\s"'#]+)/m.exec(block)?.[1];
  if (!base) return null;
  try {
    assertSafeGitRef(base, "base");
  } catch {
    return null;
  }
  return base;
}

/**
 * The ref to use for a branch name (REQ-922): origin's when the local branch
 * is missing or behind it — nobody updates their local develop, and behind
 * origin it makes every colleague's merged commit look like this change's
 * (REQ-148) — the local one when it already holds origin's.
 */
export function freshest(dir: string, name: string): string | null {
  const remote = `origin/${name}`;
  if (!exists(dir, name)) return exists(dir, remote) ? remote : null;
  if (!exists(dir, remote)) return name;
  return git(dir, ["merge-base", "--is-ancestor", remote, name]).status === 0 ? name : remote;
}

/** The branch checked out, else the CI's name for it on a detached HEAD, else "". */
export function currentBranch(dir: string, env: Record<string, string | undefined>): string {
  const r = git(dir, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const name = r.status === 0 ? r.stdout.trim() : "";
  return name && name !== "HEAD" ? name : ciBranch(env);
}

/** The remote's default branch, without `origin/`; null when unknown. */
export function originHead(dir: string): string | null {
  const r = git(dir, ["symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD"]);
  const ref = r.status === 0 ? r.stdout.trim() : "";
  return ref ? ref.replace(/^origin\//, "") : null;
}

const SAID: Record<BaseSource, string> = {
  flag: "--base",
  env: "SPECGATE_BASE",
  "pull-request": "the pull request",
  alm: "pr: base: in alm.config.yaml",
  gitflow: "gitflow",
  "origin-default": "the remote's default branch",
  fallback: "the usual branch names",
};

/** How a base was found, for a person: `develop (gitflow)`. */
export function describeBase(r: BaseResolution): string {
  return r.ref ? `${r.ref} (${SAID[r.source as BaseSource]})` : r.reason;
}

/** The base branch of REQ-920, or why there is none. */
export function resolveBaseBranch(
  dir: string,
  explicit = "",
  env: Record<string, string | undefined> = process.env
): BaseResolution {
  const input = {
    explicit,
    env,
    branch: currentBranch(dir, env),
    prBase: almPrBase(dir),
    originHead: originHead(dir),
  };
  const candidates = baseCandidates(input);
  for (const c of candidates) {
    let ref: string | null = null;
    try {
      assertSafeGitRef(c.ref, "base");
      ref = freshest(dir, c.ref);
    } catch {
      ref = null;
    }
    const met = ref ? git(dir, ["merge-base", "HEAD", ref]) : null;
    if (ref && met && met.status === 0 && met.stdout.trim()) {
      return { ref, commit: met.stdout.trim(), source: c.source, reason: "" };
    }
    // REQ-921: a base someone named is never swapped for another.
    if (c.named) {
      return {
        ref: null,
        commit: "",
        source: c.source,
        reason: `the base ${c.ref}, named by ${SAID[c.source]}, is not here or shares no history with HEAD: fetch it or correct it`,
      };
    }
  }
  if (isBaseBranch(input)) {
    return {
      ref: null,
      commit: "",
      source: null,
      reason: `this is ${input.branch}, the base branch: nothing to compare with`,
      onBase: true,
    };
  }
  return { ref: null, commit: "", source: null, reason: "no base branch found" };
}

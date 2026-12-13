/**
 * The base branch a change is measured against (REQ-920): one order for every
 * command. Pure — the facts come from git through an adapter, which keeps the
 * first candidate that exists and shares history with HEAD.
 *
 * Before this module the base was found in four places with four orders; in a
 * gitflow project the ids were compared with `develop` and the quality checks
 * with `main` (#619).
 */

/** Where a candidate came from, said to the person beside the base. */
export type BaseSource =
  "flag" | "env" | "pull-request" | "alm" | "gitflow" | "origin-default" | "fallback";

export interface BaseCandidate {
  ref: string;
  source: BaseSource;
  /**
   * Named by the person or the CI (REQ-921): when it cannot be used, the
   * search stops — a typo in `--base` must not quietly become `main`.
   */
  named: boolean;
}

export interface BaseInput {
  /** `--base`. */
  explicit: string;
  /** The process environment: SPECGATE_BASE and the CI variables. */
  env: Record<string, string | undefined>;
  /** The branch checked out, or the CI's name for it on a detached HEAD; "" when none. */
  branch: string;
  /** `pr: base:` of `alm.config.yaml`. */
  prBase: string | null;
  /** The remote's default branch, without `origin/`. */
  originHead: string | null;
}

/** The branch a pull request targets, as each CI provider names it. */
const PR_TARGET_VARS = [
  "GITHUB_BASE_REF",
  "CI_MERGE_REQUEST_TARGET_BRANCH_NAME",
  "SYSTEM_PULLREQUEST_TARGETBRANCH",
  "CHANGE_TARGET",
];

/** The branch being built on a detached HEAD, as each CI provider names it. */
const CI_BRANCH_VARS = [
  "GITHUB_HEAD_REF",
  "GITHUB_REF_NAME",
  "CI_COMMIT_REF_NAME",
  "BUILD_SOURCEBRANCH",
  "BRANCH_NAME",
];

const shortRef = (ref: string) => ref.trim().replace(/^refs\/heads\//, "");

/** The CI's pull request target, or "". */
export function pullRequestTarget(env: Record<string, string | undefined>): string {
  for (const v of PR_TARGET_VARS) if (env[v]) return shortRef(env[v] as string);
  return "";
}

/** The branch the CI is building, for a detached HEAD, or "". */
export function ciBranch(env: Record<string, string | undefined>): string {
  for (const v of CI_BRANCH_VARS) if (env[v]) return shortRef(env[v] as string);
  return "";
}

/** Gitflow's base for a branch name: develop for features and bugfixes, main for releases and hotfixes. */
export function gitflowBases(branch: string): string[] {
  if (/^(feature|bugfix)\//.test(branch)) return ["develop"];
  if (/^(release|hotfix)\//.test(branch)) return ["main", "master"];
  return [];
}

/**
 * True when the branch checked out is one an inferred base would have been
 * (REQ-956): the base branch itself, with nothing to compare with.
 */
export function isBaseBranch(input: BaseInput): boolean {
  const self = shortRef(input.branch);
  if (!self) return false;
  return [input.prBase, input.originHead, "main", "master", "develop"].some(
    (r) => shortRef(r || "") === self
  );
}

/** Every candidate, in the order REQ-920 gives, without repeats. */
export function baseCandidates(input: BaseInput): BaseCandidate[] {
  const out: BaseCandidate[] = [];
  const self = shortRef(input.branch);
  const add = (ref: string | null | undefined, source: BaseSource, named = false) => {
    const r = shortRef(ref || "");
    // REQ-956: the branch checked out is never its own inferred base.
    if (!named && r === self) return;
    if (r && !out.some((c) => c.ref === r)) out.push({ ref: r, source, named });
  };
  add(input.explicit, "flag", true);
  add(input.env.SPECGATE_BASE, "env", true);
  add(pullRequestTarget(input.env), "pull-request", true);
  add(input.prBase, "alm");
  for (const b of gitflowBases(input.branch)) add(b, "gitflow");
  add(input.originHead, "origin-default");
  for (const b of ["main", "master", "develop"]) add(b, "fallback");
  return out;
}

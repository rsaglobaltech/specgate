/**
 * The tests of what was delivered before, as they were (REQ-1002).
 *
 * A red test of a delivered requirement is repaired in its code. An agent that
 * bends the test instead leaves a green suite, so the files it changed are run
 * once more as they were before it started.
 */

import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { isTestFile } from "../../../packages/core/src/infrastructure/DerivedMatrixSources";
import { deliveredRequirements, type QueueItem } from "../../cli/commands/spec/StatusCommand";
import { isApproved } from "../../lib/approvals";
import { inFlightRequirements, leavingRequirements } from "../../lib/in-flight";
import { projectFiles } from "../../lib/affected";
import { nameInCode } from "../../lib/old-tests";
import { cannotLoad } from "../../../packages/core/src/domain/OldTests";
import { git } from "./shared";

export interface OldTest {
  file: string;
  /** The delivered requirements it named before the attempt. */
  requirements: QueueItem[];
  /** What it held before the attempt. */
  before: Buffer;
}

/** The commit the requirement's work started from. */
function startOf(worktreeDir: string, projectDir: string, baseRef: string): string {
  // `HEAD` names the project's commit, not the worktree's: resolve it there.
  const ref = (git(projectDir, ["rev-parse", baseRef]).stdout || "").trim();
  const base = ref ? git(worktreeDir, ["merge-base", ref, "HEAD"]) : null;
  return (base?.status === 0 && base.stdout.trim()) || "HEAD";
}

/**
 * The test files changed or removed since the work started that named a
 * delivered requirement then. Not those naming one an approved change modifies
 * or removes: a person agreed that its test changes.
 */
export function changedOldTests(
  worktreeDir: string,
  projectDir: string,
  baseRef: string
): OldTest[] {
  const start = startOf(worktreeDir, projectDir, baseRef);
  const diff = git(worktreeDir, [
    "diff",
    "--name-only",
    "--no-renames",
    "--diff-filter=MDT",
    "--relative",
    "-z",
    start,
  ]);
  const files = (diff.stdout || "").split("\0").filter((f) => f && isTestFile(f));
  if (files.length === 0) return [];
  const delivered = deliveredRequirements(worktreeDir);
  const agreed = new Set([
    ...inFlightRequirements(worktreeDir)
      .filter((r) => r.op === "modified" && isApproved(worktreeDir, r.change))
      .map((r) => r.id),
    ...[...leavingRequirements(worktreeDir)]
      .filter(([, change]) => isApproved(worktreeDir, change))
      .map(([id]) => id),
  ]);
  return files.flatMap((file) => {
    const shown = spawnSync("git", ["-C", worktreeDir, "show", `${start}:./${file}`], {
      maxBuffer: 64 * 1024 * 1024,
    });
    if (shown.status !== 0) return [];
    const named = new Set(shown.stdout.toString("utf8").match(/\bREQ-\d+\b/g));
    if ([...named].some((id) => agreed.has(id))) return [];
    const requirements = delivered.filter((r) => named.has(r.requirement));
    return requirements.length > 0 ? [{ file, requirements, before: shown.stdout }] : [];
  });
}

/** Run `body` with the old tests in place of the attempt's, and put these back. */
export function withOldTests<T>(worktreeDir: string, tests: readonly OldTest[], body: () => T): T {
  const now = tests.map(({ file }) => {
    const at = path.join(worktreeDir, file);
    return { at, content: fs.existsSync(at) ? fs.readFileSync(at) : null };
  });
  try {
    tests.forEach(({ before }, i) => {
      fs.mkdirSync(path.dirname(now[i].at), { recursive: true });
      fs.writeFileSync(now[i].at, before);
    });
    return body();
  } finally {
    for (const { at, content } of now) {
      if (content === null) fs.rmSync(at, { force: true });
      else fs.writeFileSync(at, content);
    }
  }
}

/**
 * verify-on-openspec REQ-1019: what fails when `run` runs the suite with the
 * old tests in place, and the tests that only cannot load on the new code. When
 * some cannot, each is asked alone, so that one that moved hides none bent.
 */
export function oldTestsRed(
  worktreeDir: string,
  tests: readonly OldTest[],
  run: (some: readonly OldTest[]) => string | null
): { red: string | null; bent: readonly OldTest[]; moved: OldTest[] } {
  const asked = (some: readonly OldTest[]) => withOldTests(worktreeDir, some, () => run(some));
  const red = asked(tests);
  if (red === null) return { red, bent: [], moved: [] };
  const inCode = nameInCode(worktreeDir, projectFiles(worktreeDir) ?? []);
  if (!cannotLoad(red, inCode)) return { red, bent: tests, moved: [] };
  const alone = tests.map((test) => ({ test, output: tests.length === 1 ? red : asked([test]) }));
  const moved = alone.filter((a) => a.output !== null && cannotLoad(a.output, inCode));
  const bent = alone.filter((a) => a.output !== null && !moved.includes(a));
  return {
    red: bent[0]?.output ?? null,
    bent: bent.map((a) => a.test),
    moved: moved.map((a) => a.test),
  };
}

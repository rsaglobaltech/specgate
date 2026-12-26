/**
 * Several changes closed in one command (archive-several REQ-1035, REQ-1036):
 * what keeps them from being closed together, a rehearsal of all of them on a
 * copy, and the project as it was when writing one of them fails.
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  ArchiveChangeUseCase,
  type ArchiveOptions,
} from "../../packages/core/src/application/ArchiveChangeUseCase";
import type { ArchivePlan } from "../../packages/core/src/domain/ArchivePlan";
import { parseDelta } from "../../packages/core/src/domain/SpecParser";
import { listDeltas } from "../../packages/core/src/infrastructure/ChangeWorkspace";
import { DiskProjectRepository } from "../../packages/core/src/infrastructure/DiskProjectRepository";
import { type Diagnostic, error } from "./diagnostics";

/** Everything archiving a change may write. */
const WRITTEN = ["docs/specs", "features", "spec.md", ".gitattributes"];

/** A change named twice, and a requirement that two of the changes touch. */
export function notTogether(projectDir: string, ids: readonly string[]): Diagnostic[] {
  const twice = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  if (twice.length > 0)
    return twice.map((id) =>
      error("archive_change_not_found", `Change "${id}" is named twice: it can be closed once.`, {
        target: id,
        fix: "Name each change once.",
      })
    );
  const owner = new Map<string, string>();
  const out: Diagnostic[] = [];
  for (const id of ids)
    for (const req of requirementsOf(projectDir, id)) {
      const other = owner.get(req);
      if (other)
        out.push(
          error("change_overlap", `${req} is changed by ${other} and by ${id}: none was closed.`, {
            target: req,
            fix: `Close them one at a time: \`specgate archive ${other}\`, then ${id}.`,
          })
        );
      else owner.set(req, id);
    }
  return out;
}

/** Every requirement a change adds, modifies, removes or renames. */
function requirementsOf(projectDir: string, id: string): Set<string> {
  const out = new Set<string>();
  for (const d of listDeltas(projectDir, id)) {
    const delta = parseDelta(fs.readFileSync(d.file, "utf8"));
    for (const list of [delta.added, delta.modified, delta.removed])
      for (const r of list) if (r.id) out.add(r.id);
  }
  return out;
}

/**
 * Plan each change over what the ones before it leave, on a copy: the second
 * one's plan depends on the first one's result, and nothing is written yet.
 * Stops at the first that cannot be closed.
 */
export function rehearse(
  projectDir: string,
  changes: ReadonlyArray<{ id: string; options: ArchiveOptions }>
): { plans: ArchivePlan[]; root: string } {
  const real = new DiskProjectRepository(projectDir);
  const linked = changes.find((c) => real.isChangeSymlink(c.id));
  if (linked) {
    const plan = new ArchiveChangeUseCase(real).execute(linked.id, linked.options);
    return { plans: [plan], root: projectDir };
  }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-archive-"));
  try {
    copyWritten(projectDir, root);
    const repo = new DiskProjectRepository(root);
    const plans: ArchivePlan[] = [];
    for (const { id, options } of changes) {
      const plan = new ArchiveChangeUseCase(repo).execute(id, options);
      plans.push(plan);
      if (!plan.ok) break;
      repo.executePlan(plan);
    }
    return { plans, root };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

/** Run `write`; when it throws, leave the project's files as they were. */
export function allOrNothing(projectDir: string, write: () => void): void {
  const kept = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-before-"));
  let restored = true;
  try {
    copyWritten(projectDir, kept);
    try {
      write();
    } catch (err) {
      restored = false;
      try {
        for (const rel of WRITTEN) putBack(path.join(kept, rel), path.join(projectDir, rel));
        restored = true;
      } catch (undo) {
        throw new Error(
          `${(err as Error).message}. Putting the files back failed too (${(undo as Error).message}): they are in ${kept}`
        );
      }
      throw err;
    }
  } finally {
    // What could not be put back is not thrown away.
    if (restored) fs.rmSync(kept, { recursive: true, force: true });
  }
}

/** Links are followed: a rehearsal that kept one would write into the project. */
function copyWritten(from: string, to: string): void {
  for (const rel of WRITTEN) {
    const source = path.join(from, rel);
    if (fs.existsSync(source))
      fs.cpSync(source, path.join(to, rel), { recursive: true, dereference: true });
  }
}

/** Make `now` read as `before`, touching only what differs. */
function putBack(before: string, now: string): void {
  const was = fs.statSync(before, { throwIfNoEntry: false });
  const is = fs.statSync(now, { throwIfNoEntry: false });
  if (!was) {
    fs.rmSync(now, { recursive: true, force: true });
    return;
  }
  if (is && is.isDirectory() !== was.isDirectory())
    fs.rmSync(now, { recursive: true, force: true });
  if (was.isDirectory()) {
    fs.mkdirSync(now, { recursive: true });
    const names = new Set([...fs.readdirSync(before), ...fs.readdirSync(now)]);
    for (const name of names) putBack(path.join(before, name), path.join(now, name));
    return;
  }
  const contents = fs.readFileSync(before);
  if (!is?.isFile() || !contents.equals(fs.readFileSync(now))) fs.writeFileSync(now, contents);
}

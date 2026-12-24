/**
 * Whether each scenario of a delivered requirement is proved (honest-delivery
 * REQ-977): asked by `apply` before it writes Implemented, and by
 * `check` of what a branch delivered, so writing the status by hand is no way
 * round it.
 */
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { requirementsIn } from "../../packages/core/src/domain/DerivedMatrix";
import { withoutFences } from "../../packages/core/src/domain/QuotedText";
import { unprovedScenarios } from "../../packages/core/src/domain/ScenarioProof";
import type { UnprovedScenario } from "../../packages/core/src/domain/ScenarioProof";
import { replaceBetween } from "../../packages/core/src/domain/TextBetween";
import { skippedTestNaming } from "../../packages/core/src/domain/SkippedTests";
import { artifactFile, declaredPaths } from "../../packages/core/src/domain/DeclaredArtifacts";
import { readDerivationSources } from "../../packages/core/src/infrastructure/DerivedMatrixSources";
import { resolveBaseBranch } from "./base-branch";
import { levelOf, readGatePolicy } from "./gate-policy";

export interface UnprovedCases {
  scenarios: UnprovedScenario[];
  /**
   * The tests of an explicit `test=` that were there before this branch:
   * adopting a project never asks for a change to a test already written, so
   * the scenarios are said and the delivery goes on.
   */
  excusedBy: string | null;
}

/** `SCN-031b — Already sent`, or the title of a scenario with no id. */
export const scenarioLabel = (s: UnprovedScenario) =>
  s.id && s.title && !s.title.startsWith(s.id) ? `${s.id} — ${s.title}` : s.title || s.id;

/**
 * The scenarios of `id` nothing proves by name; none under `coverage: off`.
 * `judgedDir` is the project as it will be once its open changes are archived.
 */
export function unprovedCases(projectDir: string, judgedDir: string, id: string): UnprovedCases {
  const none = { scenarios: [], excusedBy: null };
  if (levelOf(readGatePolicy(projectDir), "coverage") === "off") return none;
  const sources = readDerivationSources(judgedDir);
  const scenarios = unprovedScenarios(id, sources);
  if (scenarios.length === 0) return none;
  const declared = [sources.spec, ...(sources.capabilities || []).map((c) => c.source)]
    .flatMap((text) => requirementsIn(text))
    .find((r) => r.id === id)?.trace.test;
  return { scenarios, excusedBy: declared && onBase(projectDir, declared) ? declared : null };
}

/** Every file of a `test=` existed where the branch left its base; HEAD when there is no base. */
function onBase(projectDir: string, declared: string): boolean {
  const git = (...args: string[]) => spawnSync("git", args, { cwd: projectDir, encoding: "utf8" });
  const prefix = git("rev-parse", "--show-prefix");
  // Outside git nothing says when a test was written: the link is taken at its word.
  if (prefix.status !== 0) return true;
  const at = resolveBaseBranch(projectDir, "").commit || "HEAD";
  return declaredPaths(declared).every(
    (p) =>
      git("cat-file", "-e", `${at}:${prefix.stdout.trim()}${artifactFile(p).replace(/^\.\//, "")}`)
        .status === 0
  );
}

/** Where a skipped test names one of `ids`: `test/a.test.js:4`, or null. */
export function skippedTestOf(judgedDir: string, ids: readonly string[]): string | null {
  for (const t of readDerivationSources(judgedDir).tests)
    for (const id of ids) {
      const line = id ? skippedTestNaming(t.path, t.source, id) : 0;
      if (line) return `${t.path}:${line}`;
    }
  return null;
}

/** Why the delivery is refused, and what to do. */
export function unprovedRefusal(
  judgedDir: string,
  id: string,
  scenarios: readonly UnprovedScenario[],
  again: string
): { code: string; message: string; fix: string } {
  const skipped = skippedTestOf(
    judgedDir,
    scenarios.map((s) => s.id)
  );
  return {
    code: "apply_scenario_not_proved",
    message:
      `no test proves ${scenarios.map(scenarioLabel).join("; ")}` +
      (skipped ? ` — the test at ${skipped} is skipped, and a skipped test proves nothing` : ""),
    fix:
      `write a test for each that checks what it says and names it (${scenarios.map((s) => s.id || `"${s.title}"`).join(", ")}) — ` +
      `naming ${id} alone proves no scenario —, then run ${again}`,
  };
}

const DELIVERED = /^(Implemented|Verified|Released)$/;
const SPECS = /^(spec\.md|docs\/specs\/capabilities\/.+\/spec\.md)$/;
const DELTAS = /^docs\/specs\/changes\/(?!archive\/)[^/]+\/specs\/.+\/spec\.md$/;

/** Each delivered requirement of a set of spec files, and its section as text. */
function delivered(files: Iterable<[rel: string, text: string]>): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const [rel, raw] of files) {
    // A requirement a change removes is not one it delivers.
    const text = withoutFences(
      DELTAS.test(rel)
        ? raw.replace(/^## REMOVED Requirements[\s\S]*?(?=^## |(?![\s\S]))/gm, "")
        : raw
    );
    for (const section of text.split(/^(?=#{2,4}\s+(?:Requirement:\s*)?REQ-)/m)) {
      const req = requirementsIn(section)[0];
      if (!req || !DELIVERED.test(req.trace.status || "")) continue;
      const own = section.split(/^## /m).slice(section.startsWith("## ") ? 1 : 0)[0];
      const said = replaceBetween(own.replace(/^#+\s+/, ""), "<!--", "-->")
        .replace(/\s+/g, " ")
        .trim();
      out.set(req.id, (out.get(req.id) || new Set()).add(said));
    }
  }
  return out;
}

/**
 * The requirements the project delivers now and did not at `commit`, or whose
 * text it changed since: what this branch says it delivered.
 */
export function deliveredSince(projectDir: string, commit: string): string[] {
  const wanted = (rel: string) => SPECS.test(rel) || DELTAS.test(rel);
  const git = (...args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const here: Array<[string, string]> = [];
  const walk = (rel: string) => {
    const full = path.join(projectDir, rel);
    if (!fs.existsSync(full)) return;
    if (!fs.statSync(full).isDirectory()) {
      if (wanted(rel)) here.push([rel, fs.readFileSync(full, "utf8")]);
      return;
    }
    for (const name of fs.readdirSync(full).sort()) walk(`${rel}/${name}`);
  };
  for (const root of ["spec.md", "docs/specs/capabilities", "docs/specs/changes"]) walk(root);
  const prefix = git("rev-parse", "--show-prefix").stdout.trim();
  const there: Array<[string, string]> = git(
    "ls-tree",
    "-r",
    "--name-only",
    commit,
    "--",
    "spec.md",
    "docs/specs/capabilities",
    "docs/specs/changes"
  )
    .stdout.split("\n")
    .filter(wanted)
    .map((rel) => [rel, git("show", `${commit}:${prefix}${rel}`).stdout]);
  const before = delivered(there);
  return [...delivered(here)]
    .filter(([id, texts]) => [...texts].some((t) => !before.get(id)?.has(t)))
    .map(([id]) => id)
    .sort();
}

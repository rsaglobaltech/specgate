/**
 * The organization's principles as `check` sees them (REQ-330..332): the
 * version this repository follows, whether its source has a newer one, and the
 * principles' machine checks.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import * as vm from "node:vm";
import { error, warning, type Diagnostic } from "./diagnostics";
import { forShell } from "./shell-command";
import { placed, type CommandPlace } from "./command-place";
import {
  PRINCIPLES_FILE,
  compareVersions,
  inPrinciple,
  parsePrinciples,
  type PrinciplesDoc,
} from "../../packages/core/src/domain/Principles";
import { parseYamlLite } from "../../packages/core/src/domain/YamlLite";
import { readLock } from "../specops/lock";
import { liveSpawn } from "./live";

export interface SteeringResult {
  /** Null when the repository has no principles file. */
  principles: { version: string; source: string; checked: number } | null;
  findings: Diagnostic[];
}

/** The version a pack's source declares, when the source is a local folder. */
function packVersion(projectDir: string, packId: string): string | null {
  let lock;
  try {
    lock = readLock(projectDir);
  } catch {
    return null;
  }
  const entry = lock?.packs.find((p) => p.pack_id === packId);
  if (!entry) return null;
  const repo = path.resolve(projectDir, String(entry.repo || ""));
  if (!fs.existsSync(repo) || !fs.statSync(repo).isDirectory()) return null;
  const candidates = [entry.pack, entry.pack_id, ""].filter((x) => x !== undefined);
  for (const sub of candidates) {
    const file = path.join(repo, String(sub), "pack.yaml");
    if (!fs.existsSync(file)) continue;
    try {
      const meta = parseYamlLite(fs.readFileSync(file, "utf8")).metadata as
        Record<string, unknown> | undefined;
      if (meta && meta.version) return String(meta.version);
    } catch {
      return null;
    }
  }
  return null;
}

/** The version the source offers, and how to take it; null when unknown. */
function upstream(
  projectDir: string,
  doc: PrinciplesDoc
): { version: string; update: string } | null {
  if (!doc.source) return null;
  if (doc.source.startsWith("pack:")) {
    const id = doc.source.slice("pack:".length).trim();
    const version = packVersion(projectDir, id);
    return version ? { version, update: `specgate specops sync --pack ${id}` } : null;
  }
  const file = path.resolve(projectDir, doc.source);
  if (!fs.existsSync(file)) return null;
  const version = parsePrinciples(fs.readFileSync(file, "utf8")).version;
  return version
    ? { version, update: `copy ${doc.source} over ${PRINCIPLES_FILE}, and review what changed` }
    : null;
}

/** Files a pattern principle reads: tracked ones, or every file without git. */
function projectFiles(projectDir: string): string[] {
  const r = spawnSync("git", ["-C", projectDir, "ls-files"], { encoding: "utf8" });
  if (r.status === 0) return (r.stdout || "").split("\n").filter(Boolean);
  const out: string[] = [];
  const skip = new Set([".git", "node_modules", "dist", "target", "build"]);
  const walk = (rel: string) => {
    for (const e of fs.readdirSync(path.join(projectDir, rel), { withFileTypes: true })) {
      if (skip.has(e.name)) continue;
      const p = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(p);
      else out.push(p);
    }
  };
  walk("");
  return out;
}

/** How long the pattern of one principle reads the project (REQ-1012). */
const PATTERN_MS = 5000;
const FIND = new vm.Script(
  "(() => { const out = []; for (let i = 0; i < lines.length; i++) if (pattern.test(lines[i])) out.push(i); return out; })()"
);

/** The lines a pattern matches, or null when it does not end in time: a pattern alone cannot be stopped. */
function linesWith(
  pattern: RegExp,
  lines: string[],
  timeout: number
): { found: number[]; ms: number } | null {
  if (timeout < 1) return null;
  const started = Date.now();
  try {
    const found = FIND.runInNewContext({ pattern, lines }, { timeout: Math.ceil(timeout) });
    return { found: [...found], ms: Date.now() - started };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ERR_SCRIPT_EXECUTION_TIMEOUT") return null;
    throw err;
  }
}

export function steering(projectDir: string): SteeringResult {
  const file = path.join(projectDir, PRINCIPLES_FILE);
  if (!fs.existsSync(file)) return { principles: null, findings: [] };
  const doc = parsePrinciples(fs.readFileSync(file, "utf8"));
  const findings: Diagnostic[] = [];

  const up = upstream(projectDir, doc);
  if (up && doc.version && compareVersions(up.version, doc.version) > 0) {
    findings.push(
      warning(
        "principles_behind",
        `This repository follows the principles ${doc.version}; ${doc.source} has ${up.version}.`,
        { target: PRINCIPLES_FILE, fix: up.update }
      )
    );
  }

  let files: string[] | null = null;
  let checked = 0;
  for (const p of doc.principles) {
    const make = p.level === "warn" ? warning : error;
    if (p.run) {
      checked++;
      const r = liveSpawn(
        forShell(p.run),
        null,
        { cwd: projectDir, encoding: "utf8" },
        { label: `Principle ${p.id}` }
      );
      if (r.status !== 0) {
        findings.push(
          make(
            "principle_failed",
            `Principle ${p.id} (${p.title}): \`${p.run}\` exited ${r.status}.`,
            {
              target: p.id,
              fix: `Make \`${p.run}\` pass, or change ${p.id} in ${PRINCIPLES_FILE} on purpose.`,
            }
          )
        );
      }
    }
    if (p.forbid) {
      checked++;
      let pattern: RegExp;
      try {
        pattern = new RegExp(p.forbid);
      } catch {
        findings.push(
          error(
            "principle_invalid",
            `Principle ${p.id}: forbid is not a valid pattern: ${p.forbid}`,
            {
              target: p.id,
            }
          )
        );
        continue;
      }
      files = files || projectFiles(projectDir);
      const hits: string[] = [];
      let left = PATTERN_MS;
      let slow = "";
      for (const f of files) {
        if (f === PRINCIPLES_FILE || (p.in && !inPrinciple(p.in, f))) continue;
        let text: string;
        try {
          text = fs.readFileSync(path.join(projectDir, f), "utf8");
        } catch {
          continue;
        }
        const lines = linesWith(pattern, text.split(/\r?\n/), left);
        if (!lines) {
          slow = f;
          break;
        }
        left -= lines.ms;
        hits.push(...lines.found.map((i) => `${f}:${i + 1}`));
      }
      if (slow) {
        findings.push(
          make(
            "principle_too_slow",
            `Principle ${p.id} (${p.title}): its pattern took over ${PATTERN_MS / 1000} seconds, and was stopped in ${slow}.`,
            {
              target: p.id,
              fix: `Write the forbid of ${p.id} in ${PRINCIPLES_FILE} without a repetition inside another, as (a+)+, or read fewer files with in="…".`,
            }
          )
        );
        continue;
      }
      if (hits.length > 0) {
        findings.push(
          make(
            "principle_failed",
            `Principle ${p.id} (${p.title}): forbidden in ${hits.slice(0, 5).join(", ")}${hits.length > 5 ? ` and ${hits.length - 5} more` : ""}.`,
            { target: p.id, fix: `Remove it, or change ${p.id} in ${PRINCIPLES_FILE} on purpose.` }
          )
        );
      }
    }
  }
  return { principles: { version: doc.version, source: doc.source, checked }, findings };
}

/**
 * lab-fixes REQ-693: the principles that declare `run=`, run in `dir` — the
 * harness gate's stage `principles`. Each failure: its principle, command and
 * output; a warn-level one is advice and does not fail.
 */
export function runPrinciples(
  dir: string,
  /** REQ-975: the sandbox the harness runs them in; absent, this machine. */
  place?: CommandPlace | null
): {
  failed: Array<{
    id: string;
    title: string;
    run: string;
    output: string;
    level: "error" | "warn";
  }>;
  ran: number;
} {
  const file = path.join(dir, PRINCIPLES_FILE);
  if (!fs.existsSync(file)) return { failed: [], ran: 0 };
  const doc = parsePrinciples(fs.readFileSync(file, "utf8"));
  const failed: Array<{
    id: string;
    title: string;
    run: string;
    output: string;
    level: "error" | "warn";
  }> = [];
  let ran = 0;
  for (const p of doc.principles) {
    if (!p.run) continue;
    ran++;
    const r = liveSpawn(
      forShell(placed(p.run, place)),
      null,
      {
        cwd: dir,
        encoding: "utf8",
      },
      { label: `Principle ${p.id}` }
    );
    if (r.status !== 0) {
      failed.push({
        id: p.id,
        title: p.title,
        run: p.run,
        output: `${r.stdout || ""}${r.stderr || ""}`.trim(),
        level: p.level,
      });
    }
  }
  return { failed, ran };
}

/** lab-fixes REQ-692: the principles as the agent reads them, or "" without any. */
export function principlesPromptSection(dir: string): string {
  const file = path.join(dir, PRINCIPLES_FILE);
  if (!fs.existsSync(file)) return "";
  const doc = parsePrinciples(fs.readFileSync(file, "utf8"));
  if (doc.principles.length === 0) return "";
  const lines = [
    "## Principles",
    "",
    `The project's principles (${PRINCIPLES_FILE}). The gate checks the ones that declare a check; follow all of them.`,
    "",
  ];
  for (const p of doc.principles) {
    lines.push(
      `- **${p.id} — ${p.title}**${p.statement ? `: ${p.statement}` : ""}${p.run ? ` (checked: \`${p.run}\`)` : ""}`
    );
  }
  return lines.join("\n") + "\n";
}

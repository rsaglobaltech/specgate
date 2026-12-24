import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";
import * as os from "node:os";
import { spawnSync } from "node:child_process";
import {
  contractDifferences,
  contractOf,
  contractRequirements,
  definitions,
  deltaPart,
  isContractFile,
  saysTheSame,
} from "../../packages/core/src/domain/ContractChange";
import { ciGateChanges, isCiFile } from "../../packages/core/src/domain/CiGateControls";
import {
  controlChanges,
  controlsChanged,
  stepLog,
  type ControlChange,
  type ControlRecord,
} from "../../packages/core/src/domain/ControlRecord";
import {
  BASELINE_FILE,
  parseBaseline,
  type GateBaseline,
} from "../../packages/core/src/domain/GateBaseline";
import type { HarnessSettings } from "../../packages/core/src/domain/HarnessConfig";
import { debtChanges, settingChanges } from "../../packages/core/src/domain/SettingControls";
import { isTestRunFile, testRunChanges } from "../../packages/core/src/domain/TestRunControls";
import { listChangeIds } from "../../packages/core/src/infrastructure/ChangeWorkspace";
import {
  HARNESS_CONFIG_FILE,
  readHarnessConfig,
} from "../../packages/core/src/infrastructure/HarnessConfigFile";
import {
  QUALITY_BASELINE_FILE,
  readBaseline,
} from "../../packages/core/src/infrastructure/QualityBaselineFile";
import { guardOff, stepHashes, stepRecordFile } from "../plugin/project-state";
import { fileHash, sealedAcceptance } from "./acceptance";
import { projectFiles } from "./affected";
import { isApproved, layerTexts } from "./approvals";
import { warning, type Diagnostic } from "./diagnostics";
import { gateBranch } from "./gate-branch";
import { GATE_POLICY_FILE, levelOf, parseGatePolicy, type Level } from "./gate-policy";
import type { OldTestScope } from "./old-tests";
import { policyChange } from "./policy-change";

/**
 * outside-judge REQ-747: the controls as they are in a project. Read before the
 * agent starts and when it stops, by the one who judges the run — and kept by
 * them, never written into the project.
 */

const hash = (text: string) =>
  text ? `sha256:${createHash("sha256").update(text).digest("hex")}` : "";

function read(file: string): string {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

/** A checkout with CRLF says what git's LF says. */
const lf = (text: string) => text.replace(/\r\n?/g, "\n");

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

export function controlsOf(projectDir: string): ControlRecord {
  const changes = path.join(projectDir, "docs", "specs", "changes");
  const approvals: Record<string, string> = {};
  for (const id of dirs(changes)) {
    if (id === "archive") continue;
    const line = (/^approved:.*$/m.exec(read(path.join(changes, id, "change.yaml"))) || [""])[0];
    approvals[id] = hash(lf(`${read(path.join(changes, id, "approvals.json"))}${line}`));
  }
  const evidenceDir = path.join(projectDir, ".specgate", "evidence");
  const evidence: string[] = [];
  const stepsReviewed: string[] = [];
  for (const req of dirs(evidenceDir)) {
    const text = read(path.join(evidenceDir, req, "evidence.json"));
    if (!text) continue;
    evidence.push(req);
    try {
      if (JSON.parse(text)?.steps?.reviewed) stepsReviewed.push(req);
    } catch {
      /* evidence that cannot be read says nothing of a review */
    }
  }
  return {
    // The switch as the project says it: the judge's own environment is not the agent's.
    guard: guardOff(projectDir, {}) ? "off" : "on",
    policy: hash(lf(read(path.join(projectDir, ".specgate", "gate.yaml")))),
    approvals,
    evidence,
    stepsReviewed,
    acceptance: Object.fromEntries(
      sealedAcceptance(projectDir).map((t) => {
        const text = read(path.join(projectDir, t.file));
        return [
          t.file,
          text === "" && !fs.existsSync(path.join(projectDir, t.file)) ? "" : fileHash(text),
        ];
      })
    ),
  };
}

/** What the session changed, against the reading of before it; the hook log's steps, when there is one. */
export function sessionChanged(
  projectDir: string,
  before: ControlRecord,
  hookLogFile?: string
): string[] {
  const log = hookLogFile ? stepLog(read(hookLogFile)) : [];
  return controlsChanged(before, controlsOf(projectDir), {
    log,
    now: {
      files: stepHashes(projectDir),
      recorded: log
        .map((e) => e.requirement)
        .filter((r) => fs.existsSync(stepRecordFile(projectDir, r))),
    },
  });
}

/** One thing the branch changed, and whether it stops the gate. */
export interface BranchChange {
  code: "contract_changed_on_branch" | "controls_changed_on_branch";
  severity: "error" | "warning";
  what: string;
  /** The requirement or the file changed. */
  target: string;
  /** The approved change of the branch that names it. */
  by?: string;
}

interface ApprovedChange {
  id: string;
  /** Its folder left the open changes on this branch. */
  archived: boolean;
  /** Its delta and its design. */
  text: string;
  delta: string;
}

/** The changes a person approved that this branch works on: the open ones, and those it archived. */
function approvedChanges(projectDir: string, atBase: ReadonlySet<string>): ApprovedChange[] {
  const changes = path.join(projectDir, "docs", "specs", "changes");
  const archived = dirs(path.join(changes, "archive")).filter((id) => !atBase.has(id));
  return [
    ...listChangeIds(projectDir).map((id) => ({ id, at: id, archived: false })),
    ...archived.map((id) => ({ id, at: `archive/${id}`, archived: true })),
  ]
    .filter((c) => isApproved(projectDir, c.at))
    .map((c) => {
      const specs = path.join(changes, c.at, "specs");
      const delta = dirs(specs)
        .map((capability) => lf(read(path.join(specs, capability, "spec.md"))))
        .join("\n");
      const design = layerTexts(projectDir, c.at).find((l) => l.id === "design")?.text ?? "";
      return { id: c.id, archived: c.archived, text: `${delta}\n${design}`, delta };
    });
}

/** Whether a text names a file, and not a longer path that ends or begins with it. */
function names(text: string, file: string): boolean {
  const f = file.replace(/\\/g, "/").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w./-])(?:\\./)?${f}(?![\\w/-]|\\.\\w)`).test(text);
}

/** `git cat-file --batch`: many files of one commit in one process. */
export function filesAt(projectDir: string, at: string, prefix: string, files: string[]) {
  const out = new Map<string, Buffer>();
  if (!files.length) return out;
  const r = spawnSync("git", ["cat-file", "--batch"], {
    cwd: projectDir,
    input: files.map((f) => `${at}:${prefix}${f}\n`).join(""),
    maxBuffer: 512 * 1024 * 1024,
  });
  if (r.status !== 0) return out;
  let pos = 0;
  for (const f of files) {
    const end = r.stdout.indexOf(10, pos);
    if (end < 0) break;
    const head = /^[0-9a-f]+ (\w+) (\d+)$/.exec(r.stdout.toString("utf8", pos, end));
    pos = end + 1;
    if (!head) continue;
    const size = Number(head[2]);
    if (head[1] === "blob") out.set(f, r.stdout.subarray(pos, pos + size));
    pos += size + 1;
  }
  return out;
}

const settingsOf = (dir: string): Partial<HarnessSettings> => {
  try {
    return readHarnessConfig(dir) || {};
  } catch {
    // A file that cannot be read fails where it is used.
    return {};
  }
};

const gateDebt = (dir: string): GateBaseline => {
  try {
    return parseBaseline(read(path.join(dir, BASELINE_FILE)));
  } catch {
    return { version: 1, findings: [] };
  }
};

/**
 * reviewed-controls REQ-754, REQ-983 … REQ-985, REQ-1026: what a branch changes in the
 * requirements already delivered and in the controls, against where it left
 * its base, each judged by the base's own policy. The base is read from git
 * into a folder of the check's own; an approval that left with its change into
 * the archive is not a change. `testCmd` is what the gate runs as the tests
 * when harness.config.yaml says nothing.
 */
export function branchControls(
  projectDir: string,
  base: string,
  testCmd = ""
): { state: "checked"; changed: BranchChange[] } | { state: "skipped"; reason: string } {
  const git = (args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const met = git(["merge-base", "HEAD", base]);
  if (met.status !== 0) return { state: "skipped", reason: `no common history with '${base}'` };
  const at = met.stdout.trim();
  const prefix = git(["rev-parse", "--show-prefix"]).stdout.trim();
  const listed = git(["ls-tree", "-r", "-z", "--name-only", at]);
  if (listed.status !== 0) return { state: "skipped", reason: `'${base}' cannot be read` };
  const all = listed.stdout.split("\0").filter(Boolean);
  // Before Specgate was there, nothing was agreed.
  if (!all.includes(GATE_POLICY_FILE)) return { state: "checked", changed: [] };
  // An archived change's approvals too: the tests it sealed stay sealed (REQ-779).
  const wanted =
    /^(\.specgate\/(gate\.yaml|config\.json|quality-baseline\.json|evidence\/[^/]+\/evidence\.json)|harness\.config\.yaml|docs\/specs\/gate-baseline\.json|docs\/specs\/changes\/(?!archive\/)[^/]+\/(change\.yaml|approvals\.json)|docs\/specs\/changes\/archive\/[^/]+\/approvals\.json)$/;
  const compared = (f: string) => isContractFile(f) || isTestRunFile(f) || isCiFile(f);
  const there = fs.mkdtempSync(path.join(os.tmpdir(), "specgate-base-controls-"));
  const keep = (files: string[]) => {
    const found = filesAt(projectDir, at, prefix, files);
    for (const [rel, bytes] of found) {
      fs.mkdirSync(path.dirname(path.join(there, rel)), { recursive: true });
      fs.writeFileSync(path.join(there, rel), bytes);
    }
    return found;
  };
  try {
    const found = keep(all.filter((f) => wanted.test(f) || compared(f)));
    // walkthrough-fixes-2 REQ-785: the sealed tests as they are at the base, so an unchanged one reads unchanged.
    keep(sealedAcceptance(there).map((t) => t.file));

    const policyText = lf(read(path.join(there, GATE_POLICY_FILE)));
    const level = levelOf(
      parseGatePolicy(policyText, () => gateBranch(projectDir)),
      "controls"
    );
    if (level === "off") return { state: "checked", changed: [] };

    const approved = approvedChanges(projectDir, archivedIn(all));

    const before = new Map<string, string>();
    for (const [f, bytes] of found) if (compared(f)) before.set(f, lf(bytes.toString("utf8")));
    const after = new Map<string, string>();
    for (const f of projectFiles(projectDir) ?? [])
      if (compared(f)) after.set(f, lf(read(path.join(projectDir, f))));

    return {
      state: "checked",
      changed: [
        ...contractChanged(before, after, approved, level),
        ...controlsChangedBy(projectDir, there, { before, after, policyText, testCmd }).map((c) =>
          judged(c, approved, level)
        ),
      ],
    };
  } finally {
    fs.rmSync(there, { recursive: true, force: true });
  }
}

/**
 * verify-on-openspec REQ-1020: what the branch changed in how the tests run,
 * for a project that has no gate policy of Specgate's. Only said.
 */
export function testRunFindings(
  projectDir: string,
  at: string,
  base: string,
  testCmd: string
): Diagnostic[] {
  const git = (...args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
      .stdout || "";
  const prefix = git("rev-parse", "--show-prefix").trim();
  const there = git("ls-tree", "-r", "-z", "--name-only", at).split("\0").filter(isTestRunFile);
  const before = new Map(
    [...filesAt(projectDir, at, prefix, there)].map(([f, b]) => [f, lf(b.toString("utf8"))])
  );
  const after = new Map(
    [...(projectFiles(projectDir) ?? [])]
      .filter(isTestRunFile)
      .map((f) => [f, lf(read(path.join(projectDir, f)))])
  );
  return testRunChanges(before, after, { before: [testCmd], after: [testCmd] }).map((c) =>
    warning(
      "controls_changed_on_branch",
      `${c.what} on this branch, against ${base}: a person who reviews the branch reads it before it merges.`,
      {
        target: c.file,
        file: c.file,
        fix: "Put it back as it was, or tell whoever reviews the branch why it changed.",
      }
    )
  );
}

/**
 * verify-on-openspec REQ-1019: what the tests of the base name of what was
 * delivered there, and what a change approved on the branch modifies.
 */
export function oldTestScope(projectDir: string, at: string): OldTestScope {
  const git = (...args: string[]) =>
    spawnSync("git", args, { cwd: projectDir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
      .stdout || "";
  const prefix = git("rev-parse", "--show-prefix").trim();
  const all = git("ls-tree", "-r", "-z", "--name-only", at).split("\0").filter(Boolean);
  const files = filesAt(projectDir, at, prefix, all.filter(isContractFile));
  const contract = contractOf(new Map([...files].map(([f, b]) => [f, lf(b.toString("utf8"))])));
  const owner = new Map<string, string>();
  for (const r of contract.values()) {
    if (!r.delivered) continue;
    owner.set(r.id, r.id);
    for (const s of [...r.scenarios, ...r.features])
      if (/^SCN-/.test(s.label)) owner.set(s.label, r.id);
  }
  const delivered = (source: string) => [
    ...new Set(
      (source.match(/\b(?:REQ|SCN)-[A-Za-z0-9]+\b/g) ?? []).flatMap((id) => owner.get(id) ?? [])
    ),
  ];
  const agreed = new Set(
    approvedChanges(projectDir, archivedIn(all)).flatMap((c) =>
      (["MODIFIED", "REMOVED"] as const).flatMap((part) =>
        contractRequirements(deltaPart(c.delta, part)).map((r) => r.id)
      )
    )
  );
  return { delivered, agreed: (source) => delivered(source).some((id) => agreed.has(id)) };
}

const archivedIn = (files: readonly string[]) =>
  new Set(files.flatMap((f) => /^docs\/specs\/changes\/archive\/([^/]+)\//.exec(f)?.[1] ?? []));

const fails = (weakens: boolean, level: Level) =>
  level === "error" || (level === "weakened" && weakens) ? "error" : "warning";

/** REQ-983: the delivered requirements the branch says otherwise, but where an approved change does. */
function contractChanged(
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
  approved: ApprovedChange[],
  level: Level
): BranchChange[] {
  const now = contractOf(after);
  const was = contractOf(before);
  const agreed = (id: string) =>
    approved.some((c) => {
      const is = now.get(id);
      const modified = contractRequirements(deltaPart(c.delta, "MODIFIED")).find(
        (r) => r.id === id
      );
      const removed = contractRequirements(deltaPart(c.delta, "REMOVED")).some((r) => r.id === id);
      if (!c.archived) return Boolean(modified) || removed;
      if (!is) return removed;
      if (!modified) return false;
      // REQ-1027: every place that says it says what was approved, or still what the base did.
      const base = was.get(id);
      const all = definitions(is);
      return (
        all.some((d) => saysTheSame(modified, d)) &&
        all.every(
          (d) =>
            saysTheSame(modified, d) || (base && definitions(base).some((w) => saysTheSame(w, d)))
        )
      );
    });
  return contractDifferences(was, now)
    .filter((d) => !agreed(d.id))
    .map((d) => ({
      code: "contract_changed_on_branch" as const,
      severity: fails(d.weakens, level),
      what: `${d.id}: ${d.what.join("; ")}`,
      target: d.id,
    }));
}

function controlsChangedBy(
  projectDir: string,
  there: string,
  read_: {
    before: ReadonlyMap<string, string>;
    after: ReadonlyMap<string, string>;
    policyText: string;
    testCmd: string;
  }
): ControlChange[] {
  const archived = dirs(path.join(projectDir, "docs", "specs", "changes", "archive"));
  const [was, is] = [settingsOf(there), settingsOf(projectDir)];
  const commands = (s: Partial<HarnessSettings>) =>
    [s.testCmd || read_.testCmd || "npm test", s.bddCmd || ""].filter(Boolean);
  const recorded = controlChanges(controlsOf(there), controlsOf(projectDir))
    .filter((c) => {
      const gone = /^the approval of (.+) is gone$/.exec(c.what);
      return !(gone && archived.some((a) => a.endsWith(`-${gone[1]}`)));
    })
    .map((c) =>
      c.file === GATE_POLICY_FILE
        ? policyChange(c, read_.policyText, lf(read(path.join(projectDir, GATE_POLICY_FILE))))
        : c
    );
  return [
    ...recorded,
    ...settingChanges(was, is).map((c) => ({ ...c, file: HARNESS_CONFIG_FILE })),
    ...debtChanges(
      {
        file: QUALITY_BASELINE_FILE.replace(/\\/g, "/"),
        before: readBaseline(there),
        after: readBaseline(projectDir),
      },
      { file: BASELINE_FILE, before: gateDebt(there), after: gateDebt(projectDir) }
    ),
    ...testRunChanges(read_.before, read_.after, { before: commands(was), after: commands(is) }),
    ...ciGateChanges(read_.before, read_.after),
  ];
}

/** REQ-754: what a person gave, or an approved change names, is only said. */
function judged(c: ControlChange, approved: ApprovedChange[], level: Level): BranchChange {
  const by = c.given ? undefined : approved.find((a) => names(a.text, c.file))?.id;
  return {
    code: "controls_changed_on_branch",
    severity: c.given || by ? "warning" : fails(c.weakens, level),
    what: c.what,
    target: c.file,
    ...(by ? { by } : {}),
  };
}

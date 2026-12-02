import * as fs from "node:fs";
import * as path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { listChangeIds, listDeltas } from "../../packages/core/src/infrastructure/ChangeWorkspace";
import { parseDelta } from "../../packages/core/src/domain/SpecParser";
import {
  LAYERS,
  LEGACY_DISCOVER,
  isUntouchedLayer,
} from "../../packages/core/src/domain/ChangeLayers";
import { assumptionsToReview } from "../../packages/core/src/domain/Clarification";
import { readHarnessConfig } from "../../packages/core/src/infrastructure/HarnessConfigFile";
import type { QualityConfig } from "../../packages/core/src/domain/QualityChecks";
import { dockerNeed } from "./harness-environment";
import { dockerWhyNot } from "./quality-run";
import { allQuestions, waiting } from "./clarification";
import { liveMatrix } from "./live-detail";
import { readLive } from "./live-model";
import {
  approvalBlockers,
  approvedOn,
  reviewNotes,
  type Blocker,
  type ReviewNoteRow,
} from "./change-review";
import { requestStop, runLockHolder } from "./harness-guard";
import { findCliRoot } from "./project-root";
import { cachedBySpecs } from "./studio-cache";
import { appendEvent, eventsFileFor, studioLog } from "./harness-events";
import { killTree } from "./kill-tree";
import { withQueue } from "../cli/commands/spec/StatusCommand";
import { readDerivationSources } from "../../packages/core/src/infrastructure/DerivedMatrixSources";
import { requirementTitles } from "../../packages/core/src/domain/DraftChecklist";
import { inFlightView } from "./in-flight";
import { approvalSettings, changeApprovals, gitIdentity } from "./approvals";
import {
  holdsRole,
  type ApprovalRecord,
  type Identity,
} from "../../packages/core/src/domain/Approvals";
import { capabilitiesOf } from "./studio-actions";
import { acceptanceView, startFirstAcceptanceRun, type AcceptanceView } from "./acceptance";

/**
 * What the visual studio shows and does (REQ-204..210): each read is built from
 * what the specgate commands read, and each write runs the command that makes
 * it, so the app and the CLI never disagree.
 */

const DELIVERED = new Set(["Implemented", "Verified", "Released"]);
const cli = () => path.join(findCliRoot(__dirname), "bin", "specgate.js");

function read(file: string): string | undefined {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
}

// ── Review ──────────────────────────────────────────────────────────────────

export interface DraftRequirement {
  id: string;
  title: string;
  statement: string;
  status: string;
  scenarios: Array<{ id: string; title: string; steps: string[] }>;
}

/** One layer of a change in Review (REQ-289): who owns it and whether it is written. */
export interface DraftLayer {
  id: string;
  owner: string;
  file: string;
  written: boolean;
  /** REQ-319: the approvals of its current text, how many it needs, and whether the viewer owns it. */
  approvals: ApprovalRecord[];
  quorum: number;
  approved: boolean;
  mine: boolean;
}

export interface DraftView {
  change: string;
  module: string;
  requirements: DraftRequirement[];
  layers: DraftLayer[];
  blockers: Blocker[];
  notes: ReviewNoteRow[];
  questions: Array<{ id: string; text: string; blocks: string[] }>;
}

/** The requirements a change adds or modifies, as a person reads them. */
function draftRequirements(projectDir: string, change: string): DraftRequirement[] {
  const out: DraftRequirement[] = [];
  for (const d of listDeltas(projectDir, change)) {
    let parsed: ReturnType<typeof parseDelta>;
    try {
      parsed = parseDelta(fs.readFileSync(d.file, "utf8"));
    } catch {
      continue;
    }
    for (const r of [...(parsed.added || []), ...(parsed.modified || [])]) {
      if (!r.id) continue;
      const text = Array.isArray(r.text) ? r.text.join("\n") : String(r.text || "");
      out.push({
        id: r.id,
        title: String(r.name || ""),
        statement: text
          .split(/\r?\n/)
          .filter((l) => l.trim() && !/^>|<!--/.test(l.trim()))
          .join(" ")
          .trim(),
        status: String((r.trace || {}).status || "Draft"),
        scenarios: (r.scenarios || []).map((s) => ({
          id: String(s.id || ""),
          title: String(s.name || ""),
          steps: (s.steps || []).map((st: unknown) =>
            typeof st === "string"
              ? st
              : `${(st as { keyword?: string }).keyword || ""} ${(st as { text?: string }).text || ""}`.trim()
          ),
        })),
      });
    }
  }
  return out;
}

/**
 * The change's layers with their owners, and whether each is written
 * (REQ-289, ADR-0044). A 0.27 change shows its proposal as the Discover.
 */
function draftLayers(projectDir: string, change: string, who?: Identity): DraftLayer[] {
  const dir = path.join(projectDir, "docs", "specs", "changes", change);
  const state = changeApprovals(projectDir, change);
  const settings = approvalSettings(projectDir);
  const viewer = who || gitIdentity(projectDir);
  return LAYERS.map((l) => {
    const a = state.layers.find((x) => x.layer === l.id)!;
    const file =
      l.id === "discover" && !fs.existsSync(path.join(dir, l.file)) ? LEGACY_DISCOVER : l.file;
    const text = read(path.join(dir, file));
    return {
      id: l.id,
      owner: l.owner,
      file,
      written: text !== undefined && !isUntouchedLayer(l.id, text, change),
      approvals: a.approvals,
      quorum: a.quorum,
      approved: a.approved,
      mine: holdsRole(settings, l.owner, viewer),
    };
  });
}

/** Open changes a person has not approved yet, each as Review shows it (REQ-206). */
export function drafts(projectDir: string, who?: Identity): DraftView[] {
  const open = waiting(projectDir).questions;
  return listChangeIds(projectDir)
    .filter((c) => !approvedOn(projectDir, c))
    .map((change) => ({
      change,
      module: change.replace(/^draft-/, "").replace(/-additions$/, ""),
      requirements: draftRequirements(projectDir, change),
      layers: draftLayers(projectDir, change, who),
      blockers: approvalBlockers(projectDir, change),
      notes: reviewNotes(projectDir, change),
      questions: open
        .filter((q) => q.change === change)
        .map((q) => ({ id: q.id, text: q.text, blocks: q.blocks })),
    }))
    .filter((d) => d.requirements.length > 0);
}

// ── Every change (REQ-439) ──────────────────────────────────────────────────

export interface ChangeView {
  id: string;
  /** The brief's module a draft is for (`draft-orders` → `orders`), or null. */
  module: string | null;
  /** When a person approved it, or "". */
  approved: string;
  requirements: Array<{ id: string; title: string; status: string }>;
  delivered: number;
  tasks: { done: number; total: number; items: Array<{ text: string; done: boolean }> };
  proposal: string;
  /** Every requirement in it delivered: archive takes it. */
  canArchive: boolean;
  /** The ticket it was opened from, and its address on the ALM when that is known (REQ-447). */
  ticket: string | null;
  ticketUrl: string | null;
  /** Its acceptance tests and the last first run of them, or null when it lists none (REQ-844). */
  acceptance: (AcceptanceView & { run: AcceptanceRunView | null }) | null;
}

/** The first run after a seal: running, or what it said (REQ-844). */
export type AcceptanceRunView =
  { running: true } | { running: false; command: string; passed: boolean; output: string };

// The first runs this studio started, by project and change; gone when it stops.
const acceptanceRuns = new Map<string, AcceptanceRunView>();
const runKey = (projectDir: string, id: string) => `${path.resolve(projectDir)}::${id}`;

/** Runs a change's just-sealed acceptance tests once, in the background (REQ-844, REQ-794). */
export function startAcceptanceRun(projectDir: string, id: string, files: string[]): boolean {
  const key = runKey(projectDir, id);
  const started = startFirstAcceptanceRun(projectDir, files, (r) =>
    acceptanceRuns.set(key, { running: false, ...r })
  );
  if (started) acceptanceRuns.set(key, { running: true });
  else acceptanceRuns.delete(key);
  return started;
}

/** Each open change with its progress, its proposal and tasks — not only the brief's drafts (REQ-439). */
/** A Jira ticket's address, from `base_url` in alm.config.yaml; null for another ALM or none. */
function ticketUrlOf(projectDir: string, key: string): string | null {
  const alm = read(path.join(projectDir, "alm.config.yaml")) || "";
  const field = (name: string) =>
    (new RegExp(`^${name}:\\s*["']?([^"'#\\s]+)["']?`, "m").exec(alm) || [])[1] || "";
  const base = field("base_url").replace(/\/+$/, "");
  return field("provider") === "jira" && /^https?:\/\//.test(base) ? `${base}/browse/${key}` : null;
}

export function changesView(projectDir: string): {
  changes: ChangeView[];
  alm: boolean;
  capabilities: string[];
} {
  const changes = listChangeIds(projectDir).map((id): ChangeView => {
    const dir = path.join(projectDir, "docs", "specs", "changes", id);
    const requirements = draftRequirements(projectDir, id).map((r) => ({
      id: r.id,
      title: r.title,
      status: r.status,
    }));
    const delivered = requirements.filter((r) => DELIVERED.has(r.status)).length;
    const items = (read(path.join(dir, "tasks.md")) || "")
      .split(/\r?\n/)
      .map((l) => /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(l))
      .filter((m): m is RegExpExecArray => !!m)
      .map((m) => ({ text: m[2].trim(), done: m[1] !== " " }));
    const proposal = read(path.join(dir, "proposal.md")) || "";
    const ticket =
      /^ticket:\s*([A-Z][A-Z0-9_]*-\d+)\s*$/m.exec(
        read(path.join(dir, "change.yaml")) || ""
      )?.[1] || null;
    return {
      id,
      module: id.startsWith("draft-") ? id.replace(/^draft-/, "").replace(/-additions$/, "") : null,
      approved: approvedOn(projectDir, id),
      requirements,
      delivered,
      tasks: { done: items.filter((t) => t.done).length, total: items.length, items },
      proposal: proposal.length > 20000 ? `${proposal.slice(0, 20000)}\n…` : proposal,
      canArchive: requirements.length > 0 && delivered === requirements.length,
      ticket,
      ticketUrl: ticket ? ticketUrlOf(projectDir, ticket) : null,
      acceptance: ((a) =>
        a ? { ...a, run: acceptanceRuns.get(runKey(projectDir, id)) || null } : null)(
        acceptanceView(projectDir, id)
      ),
    };
  });
  return {
    changes,
    alm: fs.existsSync(path.join(projectDir, "alm.config.yaml")),
    capabilities: capabilitiesOf(projectDir),
  };
}

// ── Questions ───────────────────────────────────────────────────────────────

export interface QuestionsView {
  open: Array<{
    id: string;
    change: string;
    text: string;
    blocks: string[];
    options: string[];
    from: "agent" | "draft" | "project";
  }>;
  toReview: Array<{ change: string; assumption: string; question: string; text: string }>;
}

/** Every open question with where it comes from, and the answers still to confirm (REQ-210). */
export function questionsView(projectDir: string): QuestionsView {
  const asked = new Set(
    readLive(projectDir)
      .requirements.filter((r) => r.question)
      .map((r) => r.question!.text)
  );
  const open = allQuestions(projectDir)
    .filter((q) => !q.answered)
    .map((q) => ({
      id: q.id,
      change: q.change,
      text: q.text,
      blocks: q.blocks,
      options: q.options,
      from: (asked.has(q.text) ? "agent" : q.change === "project" ? "project" : "draft") as
        "agent" | "draft" | "project",
    }));
  const toReview: QuestionsView["toReview"] = [];
  const questions = allQuestions(projectDir);
  const texts = new Map(questions.map((q) => [`${q.change}:${q.id}`, q.text]));
  // One row per question, however often it was answered (REQ-210).
  const listed = new Set<string>();
  for (const change of [...listChangeIds(projectDir), "project"]) {
    const file =
      change === "project"
        ? path.join(projectDir, "docs", "specs", "assumptions.md")
        : path.join(projectDir, "docs", "specs", "changes", change, "assumptions.md");
    for (const a of assumptionsToReview(read(file) || "")) {
      const q = (/Q\d+/.exec(a.why) || [""])[0];
      if (listed.has(`${change}:${q}`)) continue;
      listed.add(`${change}:${q}`);
      toReview.push({
        change,
        assumption: a.id,
        question: q,
        text: texts.get(`${change}:${q}`) || "",
      });
    }
  }
  // Answers written by hand: answered, not yet confirmed, still holding a requirement.
  const waiting = new Set(
    liveMatrix(projectDir)
      .filter((m) => m.status === "Needs Clarification")
      .map((m) => m.requirement)
  );
  for (const q of questions) {
    const key = `${q.change}:${q.id}`;
    if (!q.answered || q.status === "reviewed" || listed.has(key)) continue;
    if (!q.blocks.some((b) => waiting.has(b))) continue;
    listed.add(key);
    toReview.push({ change: q.change, assumption: "", question: q.id, text: q.text });
  }
  return { open, toReview };
}

/** The names `.harness/profiles.yaml` declares (REQ-211). */
function profileNames(projectDir: string): string[] {
  const text = read(path.join(projectDir, ".harness", "profiles.yaml")) || "";
  return [...text.matchAll(/^ {2}([\w.-]+):\s*$/gm)].map((m) => m[1]);
}

// ── Build ───────────────────────────────────────────────────────────────────

let installed: { claude: boolean; codex: boolean } | null = null;

/** Which agent CLIs this machine has on its PATH — looked up once per studio. */
export function agentsInstalled(): { claude: boolean; codex: boolean } {
  const has = (cmd: string) =>
    spawnSync(process.platform === "win32" ? "where" : "which", [cmd], { encoding: "utf8" })
      .status === 0;
  installed ??= { claude: has("claude"), codex: has("codex") };
  return installed;
}

export interface BuildView {
  ready: Array<{ id: string; title: string; module: string }>;
  agent: boolean;
  /** Without an agent: the agent CLIs found on the PATH, to offer (REQ-431). */
  installed?: { claude: boolean; codex: boolean };
  running: { pid: number; reqs: string[] } | null;
  estimate: { minutes: number | null; costPerRequirement: number | null };
}

/**
 * What `specgate status --json` lists, read in this process and kept until a
 * spec file changes (REQ-430); each requirement with the title its spec gives it.
 */
function plan(projectDir: string): Array<{ id: string; title: string; category: string }> {
  return cachedBySpecs(projectDir, "plan", () => {
    try {
      return withQueue(
        projectDir,
        (summary, dir) => {
          let titles = new Map<string, string>();
          try {
            const sources = readDerivationSources(dir);
            titles = requirementTitles([
              { path: "spec.md", source: sources.spec },
              ...(sources.capabilities || []),
            ]);
          } catch {
            /* titles from the matrix only */
          }
          return summary.items.map((it) => {
            const own = String(it.title || "")
              .replace(/^UC-\d+\s*/, "")
              .trim();
            return {
              id: it.requirement,
              title: own && own !== "-" ? own : titles.get(it.requirement) || it.requirement,
              category: it.category,
            };
          });
        },
        { write: false }
      );
    } catch {
      return [];
    }
  });
}

/** The median of past passing requirements' durations, and their mean reported cost. */
function estimateFrom(projectDir: string): { minutesEach: number | null; costEach: number | null } {
  const durations: number[] = [];
  const runs = path.join(projectDir, ".harness", "runs");
  let files: string[] = [];
  try {
    files = fs.readdirSync(runs).filter((f) => f.endsWith(".json"));
  } catch {
    /* no runs yet */
  }
  for (const f of files) {
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(runs, f), "utf8"));
      for (const r of doc.results || []) {
        if (r.result === "pass" && Number(r.durationMs) > 0) durations.push(Number(r.durationMs));
      }
    } catch {
      /* a record being written */
    }
  }
  durations.sort((a, b) => a - b);
  const median = durations.length ? durations[Math.floor(durations.length / 2)] : 0;
  const costs = readLive(projectDir)
    .requirements.map((r) => (r.usage && r.usage.cost !== null ? r.usage.cost : null))
    .filter((c): c is number => c !== null);
  return {
    minutesEach: median ? Math.round(median / 60000) : null,
    costEach: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : null,
  };
}

/** What is ready to build: not delivered, waiting for no answer, its draft approved (REQ-208). */
export function buildView(projectDir: string): BuildView {
  const matrix = liveMatrix(projectDir);
  const byReq = new Map(matrix.map((r) => [r.requirement, r]));
  const unapproved = new Set<string>();
  for (const change of listChangeIds(projectDir)) {
    if (approvedOn(projectDir, change)) continue;
    for (const r of draftRequirements(projectDir, change)) unapproved.add(r.id);
  }
  const ready = plan(projectDir)
    .filter((r) => r.category !== "DONE" && r.category !== "WAITING_FOR_ANSWER")
    .filter((r) => r.id !== "REQ-001" || byReq.has(r.id))
    .filter((r) => !unapproved.has(r.id))
    .filter((r) => (byReq.get(r.id) || { status: "" }).status !== "Needs Clarification")
    .map((r) => ({ id: r.id, title: r.title, module: (byReq.get(r.id) || { group: "" }).group }));
  const cfg = (readHarnessConfig(projectDir) || {}) as {
    agent?: string;
    attemptProfiles?: unknown[];
  };
  const est = estimateFrom(projectDir);
  const holder = runLockHolder(projectDir);
  const agent =
    Boolean(cfg.agent) || (Array.isArray(cfg.attemptProfiles) && cfg.attemptProfiles.length > 0);
  return {
    ready,
    agent,
    ...(agent ? {} : { installed: agentsInstalled() }),
    running: holder ? { pid: holder.pid, reqs: holder.reqs } : null,
    estimate: {
      minutes: est.minutesEach === null ? null : est.minutesEach * ready.length,
      costPerRequirement: est.costEach,
    },
  };
}

export type StartOutcome =
  | { ok: true; started: string[]; saved: string[]; log: string; pid: number }
  | { ok: false; code: string; message: string };

/** Start a harness run on the chosen requirements, in the background (REQ-208). */
export function startBuild(projectDir: string, reqs: string[], profile = ""): StartOutcome {
  const view = buildView(projectDir);
  if (profile && !profileNames(projectDir).includes(profile)) {
    return {
      ok: false,
      code: "build_unknown_profile",
      message: `No profile ${profile} in .harness/profiles.yaml.`,
    };
  }
  if (!view.agent && !profile) {
    return {
      ok: false,
      code: "build_no_agent",
      message:
        'No agent is configured. Choose one in Build, or run: specgate config set agent "claude -p < {prompt_file}" (it is kept in harness.config.yaml).',
    };
  }
  if (view.running) {
    return {
      ok: false,
      code: "build_running",
      message: `A run is already working on ${view.running.reqs.join(", ")}.`,
    };
  }
  const ready = new Set(view.ready.map((r) => r.id));
  const chosen = reqs.filter((r) => /^REQ-\d+$/.test(r) && ready.has(r));
  if (chosen.length === 0) {
    return {
      ok: false,
      code: "build_nothing",
      message: "None of those requirements is ready to build.",
    };
  }
  // REQ-279: said here, where the person is, not in the background run's log.
  const cfg = readHarnessConfig(projectDir) as { quality?: QualityConfig | null } | null;
  const needsDocker = dockerNeed(projectDir, (cfg && cfg.quality) || null);
  const noDocker = needsDocker ? dockerWhyNot() : null;
  if (noDocker) {
    return {
      ok: false,
      code: "build_no_docker",
      message: `${noDocker} This project needs it: ${needsDocker}.`,
    };
  }
  const saved = saveSpecification(projectDir);
  if (!saved.ok) return saved;
  const log = studioLog(projectDir, "run");
  const out = fs.openSync(log, "a");
  const child = spawn(
    process.execPath,
    [
      cli(),
      "harness",
      "run",
      "--chain",
      ...chosen.flatMap((r) => ["--req", r]),
      ...(profile ? ["--profile", profile] : []),
      "--project-dir",
      projectDir,
    ],
    {
      cwd: projectDir,
      detached: true,
      stdio: ["ignore", out, out],
      env: { ...process.env, NO_COLOR: "1" },
    }
  );
  child.unref();
  return {
    ok: true,
    started: chosen,
    saved: saved.committed,
    log: path.relative(projectDir, log).split(path.sep).join("/"),
    pid: child.pid || 0,
  };
}

/** What the studio and the drafting write: the specification, never code. */
const SPECIFICATION = [
  /^docs\/brief\.md$/,
  /^spec\.md$/,
  /^docs\/specs\//,
  /^features\//,
  /^harness\.config\.yaml$/,
  /^\.harness\/(?:profiles\.yaml|prompt-prefix\.md)$/,
];

/** Uncommitted paths, from `git status --porcelain -z`: renames give their new path. */
function uncommitted(projectDir: string): string[] | null {
  const r = spawnSync("git", ["-C", projectDir, "status", "--porcelain", "-z", "-uall"], {
    encoding: "utf8",
  });
  if (r.status !== 0) return null;
  const parts = r.stdout.split("\0").filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const status = parts[i].slice(0, 2);
    out.push(parts[i].slice(3));
    if (/[RC]/.test(status)) i += 1; // the old path of a rename follows
  }
  return out;
}

/**
 * Commit the specification the studio wrote, so the harness finds the clean
 * tree it needs (REQ-233). Anything else uncommitted is the person's work in
 * progress: the build is refused and the files are named, never committed.
 */
export function saveSpecification(
  projectDir: string
): { ok: true; committed: string[] } | { ok: false; code: string; message: string } {
  const dirty = uncommitted(projectDir);
  if (dirty === null) {
    return { ok: false, code: "build_no_git", message: "This folder is not a git repository." };
  }
  if (dirty.length === 0) return { ok: true, committed: [] };
  const other = dirty.filter((f) => !SPECIFICATION.some((re) => re.test(f)));
  if (other.length) {
    return {
      ok: false,
      code: "build_uncommitted",
      message:
        `Uncommitted files that are not the specification: ${other.slice(0, 8).join(", ")}` +
        `${other.length > 8 ? ` and ${other.length - 8} more` : ""}. Commit or stash them first.`,
    };
  }
  const email = spawnSync("git", ["-C", projectDir, "config", "user.email"], { encoding: "utf8" });
  if (!String(email.stdout || "").trim()) {
    return {
      ok: false,
      code: "build_no_identity",
      message:
        'Git does not know who you are. Run git config --global user.name "Your Name" and git config --global user.email you@example.com.',
    };
  }
  const add = spawnSync("git", ["-C", projectDir, "add", "--", ...dirty], { encoding: "utf8" });
  const commit =
    add.status === 0
      ? spawnSync(
          "git",
          [
            "-C",
            projectDir,
            "commit",
            "-q",
            "-m",
            "chore(spec): save the specification from the studio",
          ],
          { encoding: "utf8" }
        )
      : add;
  if (commit.status !== 0) {
    return {
      ok: false,
      code: "build_commit_failed",
      message: `git could not commit the specification: ${(commit.stderr || commit.stdout || "").trim()}`,
    };
  }
  return { ok: true, committed: dirty };
}

/** Ask the run in progress to stop after its current requirement (REQ-209). */
export function stopBuild(
  projectDir: string,
  now = false
): { ok: true } | { ok: false; code: string; message: string } {
  const lock = runLockHolder(projectDir);
  if (!lock) return { ok: false, code: "build_not_running", message: "No run is working." };
  requestStop(projectDir);
  if (!now) return { ok: true };
  // At once (REQ-433): the run and every process it started, then each attempt
  // it left open is ended, so Live does not show it running forever.
  killTree(lock.pid);
  for (const r of readLive(projectDir).requirements) {
    if (r.state !== "running") continue;
    appendEvent(
      eventsFileFor(projectDir, r.req),
      { type: "attempt", state: "end", result: "fail", stage: "stopped" },
      r.req,
      r.attempt
    );
  }
  return { ok: true };
}

// ── Home ────────────────────────────────────────────────────────────────────

export interface HomeView {
  project: string;
  built: number;
  total: number;
  questions: number;
  drafts: number;
  ready: number;
  modules: Array<{ name: string; done: number; total: number; waiting: number; draft: boolean }>;
  next:
    | { kind: "answer"; count: number }
    | { kind: "review"; count: number; change: string }
    | { kind: "build"; count: number }
    | { kind: "done" };
}

/** Where the project stands, and the one thing to do next (REQ-205). */
export function home(projectDir: string): HomeView {
  const matrix = liveMatrix(projectDir);
  const reqs = new Map<string, { status: string; group: string }>();
  for (const r of matrix)
    if (!reqs.has(r.requirement)) reqs.set(r.requirement, { status: r.status, group: r.group });
  reqs.delete("REQ-001");
  const built = [...reqs.values()].filter((r) => DELIVERED.has(r.status)).length;
  const open = drafts(projectDir);
  const draftReqs = new Set(open.flatMap((d) => d.requirements.map((r) => r.id)));
  const groups = new Map<string, HomeView["modules"][number]>();
  for (const [id, r] of reqs) {
    const name = r.group || "spec";
    const g = groups.get(name) || { name, done: 0, total: 0, waiting: 0, draft: false };
    g.total += 1;
    if (DELIVERED.has(r.status)) g.done += 1;
    if (r.status === "Needs Clarification") g.waiting += 1;
    if (draftReqs.has(id)) g.draft = true;
    groups.set(name, g);
  }
  const questions = waiting(projectDir).questions.length;
  const ready = buildView(projectDir).ready.length;
  const next: HomeView["next"] = questions
    ? { kind: "answer", count: questions }
    : open.length
      ? { kind: "review", count: open.length, change: open[0].change }
      : ready
        ? { kind: "build", count: ready }
        : { kind: "done" };
  return {
    project: path.basename(projectDir),
    built,
    total: reqs.size,
    questions,
    drafts: open.length,
    ready,
    modules: [...groups.values()].sort((a, b) => a.name.localeCompare(b.name)),
    next,
  };
}

/**
 * The specification gate, without the project's tests: quick enough for a page.
 *
 * Judged as `check` judges it (REQ-270): the project with its open changes
 * archived into a copy (ADR-0035). The bare `validate` said "No pasa" for a
 * reviewed draft's requirement the harness had just delivered, whose feature
 * has no row in the written matrix until the draft is archived (truck-flote, S57).
 */
export function gate(projectDir: string): { ok: boolean; findings: string[] } {
  const view = inFlightView(projectDir);
  if (view && view.problems.length > 0) {
    view.cleanup();
    return {
      ok: false,
      findings: view.problems.slice(0, 10).map((p) => `${p.change}: ${p.message}`),
    };
  }
  let r: ReturnType<typeof spawnSync>;
  try {
    r = spawnSync(process.execPath, [cli(), "validate", view ? view.dir : projectDir, "--strict"], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, NO_COLOR: "1" },
    });
  } finally {
    if (view) view.cleanup();
  }
  const said = `${r.stdout}${r.stderr}`;
  const findings = (view ? view.toProject(said) : said)
    .split("\n")
    .filter((l) => /✖/.test(l))
    .map((l) => l.replace(/^\s*✖\s*/, "").trim())
    .slice(0, 10);
  return { ok: r.status === 0, findings };
}

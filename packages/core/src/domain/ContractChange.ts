/**
 * reviewed-controls REQ-983: what a branch changed in the requirements already
 * delivered where it left its base. Pure — two sets of files in, what differs
 * out; who may change them is decided by the caller, from the changes approved.
 */
import { parseGherkin } from "./Gherkin";
import { parseTraceComment } from "./SpecParser";
import { replaceBetween } from "./TextBetween";
import { DELIVERED_STATUS, detectTraceabilityMode, parseMatrixRows } from "./TraceabilityFormat";

export interface ContractScenario {
  /** Its id, or its name when it has none. */
  label: string;
  name: string;
  /** Its name and steps, on one line. */
  text: string;
}

export interface ContractRequirement {
  id: string;
  title: string;
  text: string;
  /** In the specification. */
  scenarios: ContractScenario[];
  /** In the feature files. */
  features: ContractScenario[];
  trace: Record<string, string>;
  delivered: boolean;
}

export interface ContractDifference {
  id: string;
  /** Each difference, in words. */
  what: string[];
  /** Something agreed is gone, or the id means something else. */
  weakens: boolean;
}

const MATRIX = "docs/specs/traceability.md";
const SPEC = /^(spec\.md|docs\/specs\/capabilities\/.+\/spec\.md)$/;
const DELTA = /^docs\/specs\/changes\/(?!archive\/)[^/]+\/specs\/.+\/spec\.md$/;
/** The files a contract is read from. */
export const isContractFile = (rel: string) =>
  rel === MATRIX || SPEC.test(rel) || DELTA.test(rel) || /^features\/.+\.feature$/.test(rel);

const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const same = (a: string, b: string) => flat(a) === flat(b);
const SCN = /\bSCN-[A-Za-z0-9.-]*[A-Za-z0-9]/;

const REQUIREMENT = /^(#{2,4})\s+(?:Requirement:\s*)?(REQ-\d+)\b\s*(?:[—–:-]+\s*)?(.*)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const SCENARIO = /^(?:Scenario(?: Outline)?|Escenario|Esquema del escenario)\s*:\s*(.*)$/i;

function scenarioOf(heading: string, body: string[]): ContractScenario {
  const id = SCN.exec(heading)?.[0] || "";
  const name = flat(id ? heading.replace(id, "").replace(/^\s*[—–:-]+\s*/, "") : heading);
  return { label: id || name, name, text: flat(`${name} ${body.join(" ")}`) };
}

/** The requirements of one specification, or of the part of a delta that is given. */
export function contractRequirements(source: string): ContractRequirement[] {
  const out: ContractRequirement[] = [];
  let at: { req: ContractRequirement; level: number; body: string[] } | null = null;
  let scenario: { heading: string; body: string[] } | null = null;
  let fence = false;
  const endScenario = () => {
    if (at && scenario) at.req.scenarios.push(scenarioOf(scenario.heading, scenario.body));
    scenario = null;
  };
  const end = () => {
    endScenario();
    if (at) at.req.text = at.body.join("\n").trim();
    at = null;
  };
  const uncommented = replaceBetween(source.replace(/\r\n/g, "\n"), "<!--", "-->", (c) => {
    // The trace is read; any other comment is not part of what was agreed.
    return /specgate:trace/.test(c) ? c.replace(/\n/g, " ") : c.replace(/[^\n]/g, "");
  });
  for (const line of uncommented.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const heading = fence ? null : HEADING.exec(line.trim());
    const req = fence ? null : REQUIREMENT.exec(line.trim());
    if (req) {
      end();
      const empty = { title: flat(req[3]), text: "", scenarios: [], features: [], trace: {} };
      at = { req: { id: req[2], ...empty, delivered: false }, level: req[1].length, body: [] };
      out.push(at.req);
      continue;
    }
    if (!at) continue;
    const now = at as { req: ContractRequirement; level: number; body: string[] };
    if (heading && heading[1].length <= now.level) {
      end();
      continue;
    }
    const opens =
      heading && (SCENARIO.exec(heading[2])?.[1] ?? (SCN.test(heading[2]) && heading[2]));
    if (opens) {
      endScenario();
      scenario = { heading: opens, body: [] };
      continue;
    }
    if (line.includes("<!--") && line.includes("specgate:trace")) {
      Object.assign(now.req.trace, parseTraceComment(line));
      continue;
    }
    const open = scenario as { heading: string; body: string[] } | null;
    (open ? open.body : now.body).push(line);
  }
  end();
  return out;
}

/** Everything agreed in a project, by requirement, whichever file it is in. */
export function contractOf(files: ReadonlyMap<string, string>): Map<string, ContractRequirement> {
  const out = new Map<string, ContractRequirement>();
  // The specification first; a requirement only an open change has is read from it.
  const specs = [...files.keys()].filter((f) => SPEC.test(f)).sort();
  const deltas = [...files.keys()].filter((f) => DELTA.test(f)).sort();
  for (const rel of [...specs, ...deltas]) {
    const source = files.get(rel) || "";
    const text = DELTA.test(rel) ? deltaPart(source, "ADDED") : source;
    for (const r of contractRequirements(text)) if (!out.has(r.id)) out.set(r.id, r);
  }

  const owner = new Map<string, string>();
  const byFile = new Map<string, Set<string>>();
  const claim = (file: string, id: string) => {
    const rel = file.replace(/`/g, "").replace(/^\.\//, "").trim();
    if (rel) byFile.set(rel, (byFile.get(rel) || new Set()).add(id));
  };
  const matrix = files.get(MATRIX) || "";
  const status = new Map<string, string>();
  if (detectTraceabilityMode(matrix) === "rich") {
    for (const cells of parseMatrixRows(matrix)) {
      const id = /REQ-\d+/.exec(cells[1] || "")?.[0];
      if (!id) continue;
      if (cells[10]) status.set(id, cells[10]);
      for (const m of (cells[2] || "").matchAll(new RegExp(SCN, "g"))) owner.set(m[0], id);
      claim(cells[3] || "", id);
    }
  }
  for (const r of out.values()) {
    for (const s of r.scenarios) if (SCN.test(s.label)) owner.set(s.label, r.id);
    if (r.trace.feature) claim(r.trace.feature, r.id);
    r.delivered = DELIVERED_STATUS.has(r.trace.status || status.get(r.id) || "");
  }

  for (const rel of [...files.keys()].filter((f) => f.endsWith(".feature")).sort()) {
    const doc = parseGherkin(files.get(rel) || "");
    for (const s of doc.scenarios) {
      const tags = [...doc.featureTags, ...s.tags].map((t) => t.replace(/^@/, ""));
      const id = s.tags.map((t) => SCN.exec(t)?.[0]).find(Boolean) || SCN.exec(s.name)?.[0] || "";
      const owners = new Set(tags.filter((t) => /^REQ-\d+$/.test(t)));
      if (owners.size === 0 && owner.has(id)) owners.add(owner.get(id)!);
      const claimed = byFile.get(rel);
      if (owners.size === 0 && claimed?.size === 1) owners.add([...claimed][0]);
      const steps = s.steps.map((x) => `${x.keyword} ${x.text}`);
      const said = scenarioOf(id && !s.name.includes(id) ? `${id} ${s.name}` : s.name, steps);
      for (const o of owners) out.get(o)?.features.push(said);
    }
  }
  return out;
}

/** One section of a delta: `ADDED`, `MODIFIED` or `REMOVED`. */
export function deltaPart(delta: string, part: "ADDED" | "MODIFIED" | "REMOVED"): string {
  const m = new RegExp(
    `^## ${part} Requirements[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`,
    "m"
  ).exec(delta.replace(/\r\n/g, "\n"));
  return m ? m[1] : "";
}

/** Whether the specification says of a requirement what an approved delta says. */
export function saysTheSame(a: ContractRequirement, b: ContractRequirement): boolean {
  const d = scenarioDifferences(a.scenarios, b.scenarios);
  return (
    same(a.title, b.title) &&
    same(a.text, b.text) &&
    !d.gone.length &&
    !d.changed.length &&
    !d.added.length
  );
}

function scenarioDifferences(before: ContractScenario[], after: ContractScenario[]) {
  const find = (s: ContractScenario, among: ContractScenario[]) =>
    among.find((x) => x.label === s.label) ||
    // One given an id since is still the same one.
    among.find((x) => x.name.toLowerCase() === s.name.toLowerCase());
  const gone: ContractScenario[] = [];
  const changed: Array<[ContractScenario, ContractScenario]> = [];
  let kept = 0;
  for (const s of before) {
    const now = find(s, after);
    if (!now) gone.push(s);
    else if (!same(s.text, now.text)) changed.push([s, now]);
    else kept += 1;
  }
  return { gone, changed, kept, added: after.filter((s) => !find(s, before)) };
}

const quoted = (s: string) => {
  const t = flat(s);
  return t ? `"${t.length > 700 ? `${t.slice(0, 700)}…` : t}"` : "nothing";
};
const names = (list: ContractScenario[]) =>
  [...new Set(list.map((s) => (s.label === s.name ? s.name : flat(`${s.label} ${s.name}`))))].join(
    "; "
  );
/** What is left of a text without its notes: a note obliges nothing. */
const obligation = (s: string) => flat(s.replace(/^[ \t]*>.*$/gm, ""));

/** Each requirement delivered `before` that `after` does not say as it was. */
export function contractDifferences(
  before: ReadonlyMap<string, ContractRequirement>,
  after: ReadonlyMap<string, ContractRequirement>
): ContractDifference[] {
  const out: ContractDifference[] = [];
  for (const b of before.values()) {
    if (!b.delivered) continue;
    const a = after.get(b.id);
    if (!a) {
      out.push({ id: b.id, what: [`"${b.title}" is gone`], weakens: true });
      continue;
    }
    const what: string[] = [];
    const title = !same(b.title, a.title);
    const text = !same(b.text, a.text);
    if (title) what.push(`its title was ${quoted(b.title)} and is ${quoted(a.title)}`);
    if (text) what.push(`its text was ${quoted(b.text)} and is ${quoted(a.text)}`);
    const spec = scenarioDifferences(b.scenarios, a.scenarios);
    const feature = scenarioDifferences(b.features, a.features);
    if (spec.gone.length) what.push(`scenarios gone from the specification: ${names(spec.gone)}`);
    if (feature.gone.length) what.push(`scenarios gone from features/: ${names(feature.gone)}`);
    const seen = new Set<string>();
    for (const [was, is] of [...spec.changed, ...feature.changed]) {
      if (seen.has(was.label)) continue;
      seen.add(was.label);
      what.push(`${was.label} was ${quoted(was.text)} and is ${quoted(is.text)}`);
    }
    // A scenario of the specification written into features/ is not a new one.
    const added = [
      ...spec.added,
      ...feature.added.filter((s) => !b.scenarios.some((x) => x.label === s.label)),
    ];
    if (added.length) what.push(`scenarios added: ${names(added)}`);
    if (what.length === 0) continue;
    out.push({
      id: b.id,
      what,
      weakens:
        spec.gone.length > 0 ||
        feature.gone.length > 0 ||
        (obligation(b.text) !== "" && obligation(a.text) === "") ||
        (title && text && spec.kept + feature.kept === 0),
    });
  }
  return out;
}

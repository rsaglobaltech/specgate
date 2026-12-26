/**
 * verify-on-openspec REQ-1018: what a branch changed in what OpenSpec had
 * agreed, but for what the changes it archived say. Pure: two sets of
 * `openspec/` files in, the differences out.
 */
import type { Diagnostic } from "./Diagnostic";
import { error, warning } from "./Diagnostic";
import { slug, type SourceText } from "./ForeignSpec";
import { DELTA_SPEC, MAIN_SPEC, requirementBlocks } from "./OpenSpecReader";

interface Said {
  title: string;
  /** Its text in each copy, on one line. */
  texts: Set<string>;
  requirement: string;
  file: string;
  line: number;
}
type Texts = Map<string, Said>;
type Blocks = ReturnType<typeof requirementBlocks>;

const flat = (lines: readonly string[]) => lines.join(" ").replace(/\s+/g, " ").trim();

/** Each requirement and each scenario of some blocks, by its id. */
function add(out: Texts, capability: string, file: string, blocks: Blocks) {
  const put = (id: string, requirement: string, title: string, line: number, body: string[]) => {
    const said = out.get(id) ?? { title, texts: new Set<string>(), requirement, file, line };
    said.texts.add(flat(body));
    out.set(id, said);
  };
  for (const b of blocks) {
    const id = `openspec:${capability}/${slug(b.name)}`;
    put(id, id, b.name, b.line, b.body);
    const seen = new Map<string, number>();
    for (const s of b.scenarios) {
      const base = slug(s.name);
      const n = (seen.get(base) || 0) + 1;
      seen.set(base, n);
      put(`${id}/${n === 1 ? base : `${base}-${n}`}`, id, s.name, s.line, s.body);
    }
  }
}

function agreedTexts(files: readonly SourceText[]): Texts {
  const out: Texts = new Map();
  for (const f of files) {
    const m = MAIN_SPEC.exec(f.path);
    if (m) add(out, m[1], f.path, requirementBlocks(f.source));
  }
  return out;
}

interface ArchivedDeltas {
  /** What they say a requirement or a scenario is now. */
  says: Texts;
  modified: ReadonlySet<string>;
  removed: ReadonlySet<string>;
  /** The id a requirement had, and the one it has. */
  renamed: ReadonlyMap<string, string>;
}

const RENAMED_FROM = /^\s*[-*]?\s*FROM:\s*`?(?:###\s+)?Requirement:\s*([^`\n]+?)`?\s*$/i;
const RENAMED_TO = /^\s*[-*]?\s*TO:\s*`?(?:###\s+)?Requirement:\s*([^`\n]+?)`?\s*$/i;

/**
 * The deltas of the changes archived now that were not at the base, and what an
 * open change says that the specification already does: OpenSpec can write a
 * change into it before the archive.
 */
export function archivedSince(
  before: readonly SourceText[],
  after: readonly SourceText[]
): ArchivedDeltas {
  const archive = (f: SourceText) => {
    const m = DELTA_SPEC.exec(f.path);
    return m ? { archived: Boolean(m[1]), change: m[2], capability: m[3] } : null;
  };
  const known = new Set(before.map(archive).flatMap((c) => (c?.archived ? [c.change] : [])));
  const now = agreedTexts(after);
  const says: Texts = new Map();
  const [modified, removed] = [new Set<string>(), new Set<string>()];
  const renamed = new Map<string, string>();
  for (const f of after) {
    const at = archive(f);
    if (!at || (at.archived && known.has(at.change))) continue;
    const id = (name: string) => `openspec:${at.capability}/${slug(name)}`;
    /** The specification says it as this block does. */
    const written = (b: Blocks[number]) => {
      const block: Texts = new Map();
      add(block, at.capability, f.path, [b]);
      return b.section === "REMOVED"
        ? !now.has(id(b.name))
        : [...block].every(([k, s]) => [...s.texts].every((t) => now.get(k)?.texts.has(t)));
    };
    const blocks = requirementBlocks(f.source).filter((b) => at.archived || written(b));
    for (const b of blocks) {
      if (b.section === "REMOVED") removed.add(id(b.name));
      if (b.section === "MODIFIED") modified.add(id(b.name));
    }
    add(
      says,
      at.capability,
      f.path,
      blocks.filter((b) => b.section !== "REMOVED")
    );
    let from = "";
    for (const line of f.source.split(/\r?\n/)) {
      from = RENAMED_FROM.exec(line)?.[1] ?? from;
      const to = RENAMED_TO.exec(line)?.[1];
      if (from && to && (at.archived || (now.has(id(to)) && !now.has(id(from)))))
        renamed.set(id(from), id(to));
      if (to) from = "";
    }
  }
  return { says, modified, removed, renamed };
}

const quoted = (texts: Iterable<string>) =>
  [...texts]
    .map((t) => (t ? `"${t.length > 700 ? `${t.slice(0, 700)}…` : t}"` : "nothing"))
    .join(" and ");

/** Each requirement and scenario agreed `before` that `after` does not say as it was, or as agreed since. */
export function agreedTextChanged(
  before: readonly SourceText[],
  after: readonly SourceText[],
  since: string
): Diagnostic[] {
  const now = agreedTexts(after);
  const { says, removed, renamed } = archivedSince(before, after);
  const out: Diagnostic[] = [];
  const said = (id: string, was: Said, message: string, lost: boolean) =>
    out.push(
      (lost ? error : warning)(
        "V8_agreed_text_changed",
        `${message} — against ${since}, and no change of OpenSpec on this branch says so.`,
        {
          target: id,
          file: now.get(id)?.file ?? was.file,
          line: now.get(id)?.line ?? was.line,
          fix: "Put it back as it was, or change it through OpenSpec: a change that modifies or removes it, archived on this branch.",
        }
      )
    );
  for (const [id, was] of agreedTexts(before)) {
    if (removed.has(was.requirement)) continue;
    const requirement = renamed.get(was.requirement) ?? was.requirement;
    const here = requirement + id.slice(was.requirement.length);
    const agreed = says.get(here);
    const is = now.get(here);
    const what =
      id === was.requirement
        ? `the requirement "${was.title}"`
        : `the scenario "${was.title}" of ${was.requirement}`;
    if (!is) {
      // Its requirement gone says it for all its scenarios; a delta that leaves one out removes it.
      const whole = id !== was.requirement && !now.has(requirement);
      const dropped = id !== was.requirement && says.has(requirement) && !agreed;
      if (!whole && !dropped) said(id, was, `${what} is gone`, true);
      continue;
    }
    const known = [...is.texts].every((t) => was.texts.has(t) || agreed?.texts.has(t));
    const kept = Boolean(agreed) || [...was.texts].every((t) => is.texts.has(t));
    if (known && kept) continue;
    const lost = [...is.texts].every((t) => !t) && [...was.texts].some(Boolean);
    said(id, was, `${what} was ${quoted(was.texts)} and is ${quoted(is.texts)}`, lost);
  }
  return out;
}

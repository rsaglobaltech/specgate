/**
 * Names with wildcards, matched in one pass (REQ-1012). As a regular
 * expression, a few `*` on a name that does not match take seconds, then hours;
 * here the time is the length of the name by the length of the pattern.
 */

/** A letter as it is, or a wildcard. */
type Part =
  | { is: string }
  /** `one`: a character of a segment. `run`: any of a segment. `all`: any, across segments. `dirs`: whole folders, or none. */
  | "one"
  | "run"
  | "all"
  | "dirs";

export interface GlobDialect {
  /** `?` is one character of a segment; without it, a question mark. */
  oneChar?: boolean;
  /** What a slash after `**` is: whole folders or none, part of the `**`, or a slash. */
  slash?: "folders" | "swallowed" | "literal";
  /** The name has no segments: `*` crosses a slash. */
  flat?: boolean;
  ignoreCase?: boolean;
}

function partsOf(glob: string, dialect: GlobDialect): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < glob.length; i += 1) {
    const ch = glob[i];
    if (ch === "*" && dialect.flat) out.push("all");
    else if (ch === "*" && glob[i + 1] === "*") {
      i += 1;
      const slash = glob[i + 1] === "/" ? (dialect.slash ?? "literal") : "literal";
      if (slash !== "literal") i += 1;
      out.push(slash === "folders" ? "dirs" : "all");
    } else if (ch === "*") out.push("run");
    else if (ch === "?" && dialect.oneChar) out.push("one");
    else out.push({ is: dialect.ignoreCase ? ch.toLowerCase() : ch });
  }
  return out;
}

/** Whether the whole name matches the pattern. */
export function globMatches(glob: string, name: string, dialect: GlobDialect = {}): boolean {
  const parts = partsOf(glob, dialect);
  const LINE_END = /[\n\r\u2028\u2029]/;
  /** at[i]: the parts before `i` match the name read so far; inside[i]: `dirs` i is in a folder. */
  let at: boolean[] = new Array(parts.length + 1).fill(false);
  let inside: boolean[] = new Array(parts.length + 1).fill(false);
  at[0] = true;
  const skip = () =>
    parts.forEach((p, i) => {
      if (at[i] && (p === "run" || p === "all" || p === "dirs")) at[i + 1] = true;
    });
  skip();
  for (const raw of name.split("")) {
    const ch = dialect.ignoreCase ? raw.toLowerCase() : raw;
    const next: boolean[] = new Array(parts.length + 1).fill(false);
    const nextInside: boolean[] = new Array(parts.length + 1).fill(false);
    parts.forEach((p, i) => {
      if (typeof p === "object") next[i + 1] = next[i + 1] || (at[i] && p.is === ch);
      else if (p === "one") next[i + 1] = next[i + 1] || (at[i] && ch !== "/");
      else if (p === "run") next[i] = next[i] || (at[i] && ch !== "/");
      else if (p === "all") next[i] = next[i] || (at[i] && !LINE_END.test(ch));
      else if (at[i] || inside[i]) {
        if (ch === "/") next[i + 1] = true;
        nextInside[i] = !LINE_END.test(ch);
      }
    });
    at = next;
    inside = nextInside;
    skip();
  }
  return at[parts.length];
}

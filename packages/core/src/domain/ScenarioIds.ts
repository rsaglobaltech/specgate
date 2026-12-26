/**
 * An id for each scenario of a delta that has none (honest-delivery REQ-980):
 * `SCN-<requirement number><letter>`, the next letter free. A test names a
 * scenario by its id; one with only a title was delivered with nothing naming it.
 */

const REQUIREMENT = /^###\s+Requirement:\s*REQ-([A-Za-z0-9.]+)/;
const SCENARIO = /^(####[ \t]+Scenario:[ \t]*)(\S.*)$/;
const HAS_ID = /^SCN-[A-Za-z0-9.]+/;

/** a … z, aa, ab …: the nth suffix. */
function suffix(n: number): string {
  let out = "";
  for (let i = n; i >= 0; i = Math.floor(i / 26) - 1)
    out = String.fromCharCode(97 + (i % 26)) + out;
  return out;
}

/** The delta with its ids, and the ids given; `taken` are those already used elsewhere. */
export function withScenarioIds(
  delta: string,
  taken: ReadonlySet<string> = new Set()
): { text: string; given: string[] } {
  const used = new Set([...taken, ...(delta.match(/\bSCN-[A-Za-z0-9.]+/g) || [])]);
  const given: string[] = [];
  let req = "";
  let fenced = false;
  const lines = delta.split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) return line;
    if (/^#{1,3}\s/.test(line)) req = REQUIREMENT.exec(line)?.[1] ?? "";
    const m = SCENARIO.exec(line);
    if (!m || !req || HAS_ID.test(m[2])) return line;
    let n = 0;
    while (used.has(`SCN-${req}${suffix(n)}`)) n += 1;
    const id = `SCN-${req}${suffix(n)}`;
    used.add(id);
    given.push(id);
    return `${m[1]}${id} — ${m[2]}`;
  });
  return { text: lines.join("\n"), given };
}

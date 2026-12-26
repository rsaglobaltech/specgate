/**
 * promises-kept REQ-1026: the gate in the project's CI files, and whether a
 * branch lets the work go on although it fails. Pure: files in, changes out.
 *
 * It reads the ways each CI has of forgiving a failure, not every way a script
 * can hide one; what it cannot tell, it does not say.
 */
import type { ControlChange } from "./ControlRecord";
import { alwaysSucceeds, scriptsCalled } from "./TestRunControls";

type Files = ReadonlyMap<string, string>;
type Provider = "github" | "gitlab" | "azure" | "jenkins";

function providerOf(rel: string): Provider | null {
  if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(rel)) return "github";
  if (/^\.gitlab-ci\.ya?ml$/.test(rel)) return "gitlab";
  if (/^azure-pipelines\.ya?ml$/.test(rel)) return "azure";
  return rel === "Jenkinsfile" ? "jenkins" : null;
}

/** The files this control is read from. */
export const isCiFile = (rel: string) => providerOf(rel) !== null;

/** One place that runs the gate; `loose` says why its failure does not stop the work. */
interface Gate {
  loose: string | null;
}

// ── The command ──────────────────────────────────────────────────────────────

const GATE = /specgate[^\s"'|&;]*["']?[ \t]+check\b/;

/** The lines of a shell script, continued ones joined and comments out. */
const shellLines = (script: string) =>
  script
    .replace(/\\\r?\n/g, " ")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

/** What of a line comes after the command that runs the gate; null when it does not run it. */
function afterGate(line: string, scripts: Record<string, string>): string | null {
  const bare = line.replace(/"[^"]*"|'[^']*'/g, "''");
  // `bash -c "specgate check || true"`: the command is what is quoted.
  const text = GATE.test(bare) || !GATE.test(line) ? bare : line.replace(/["']/g, " ");
  let at = 0;
  for (const part of text.split(/(&&|\|\||;|\|)/)) {
    at += part.length;
    if (/^\s*(echo|printf)\b/.test(part)) continue;
    const m = GATE.exec(part);
    if (m) return text.slice(at - part.length + m.index + m[0].length);
    const called = scriptsCalled(part, scripts).find((s) => GATE.test(scripts[s]));
    if (called) return `${afterGate(scripts[called], {}) ?? ""} ${text.slice(at)}`;
  }
  return null;
}

/** Why a script that runs the gate succeeds when the gate fails; undefined when it does not run it. */
function shellGate(
  script: string,
  scripts: Record<string, string>,
  shell: { pipefail: boolean; stops: boolean }
): Gate | undefined {
  const lines = shellLines(script);
  for (const [i, line] of lines.entries()) {
    const after = afterGate(line, scripts);
    if (after === null) continue;
    const or = after.indexOf("||");
    const other = or < 0 ? "" : after.slice(or + 2).replace(/[{}()]/g, " ");
    if (or >= 0 && alwaysSucceeds(other.replace(/;\s*$/, "")))
      return { loose: `|| ${other.replace(/\s+/g, " ").replace(/;\s*$/, "").trim()}`.trim() };
    const last = /;\s*(true|:|exit\s+0)\s*;?\s*$/.exec(after);
    if (last) return { loose: `; ${last[1]}` };
    const pipe = /^[^|&;]*\|\s*(tee|cat)\b/.exec(after);
    if (pipe && !shell.pipefail && !/\bpipefail\b/.test(script)) return { loose: `| ${pipe[1]}` };
    const end = lines[lines.length - 1];
    if (!shell.stops && i < lines.length - 1 && /^(true|:|exit\s+0)$/.test(end))
      return { loose: end };
    return { loose: null };
  }
  return undefined;
}

/** A condition no run meets. */
function never(condition: string): boolean {
  const c = condition.replace(/^\s*\$\{\{([\s\S]*)\}\}\s*$/, "$1").trim();
  if (/^(false|0|null|!\s*true|'')$/i.test(c)) return true;
  if (c.includes("||")) return false;
  if (c.includes("&&")) return c.split("&&").some((p) => /^\(?\s*(false|0)\s*\)?$/i.test(p.trim()));
  const same =
    /^('[^']*'|"[^"]*"|\d+)\s*==\s*('[^']*'|"[^"]*"|\d+)$/.exec(c) ||
    /^eq\(\s*('[^']*'|\d+|true|false)\s*,\s*('[^']*'|\d+|true|false)\s*\)$/i.exec(c);
  return same !== null && same[1] !== same[2];
}

/** A switch that is on for every run: an expression that reads the run's context may not be. */
function on(value: string): boolean {
  const c = value.replace(/^\s*\$\{\{([\s\S]*)\}\}\s*$/, "$1").trim();
  return /^(true|yes|on|1|!\s*false|always\(\))$/i.test(c);
}

// ── The YAML files ───────────────────────────────────────────────────────────

/** A key, or an item of a list (`key` is ""), with its text. */
interface Node {
  key: string;
  value: string;
  indent: number;
  parent: Node | null;
  kids: Node[];
}

const unquoted = (v: string) => {
  const m = /^"([^"]*)"|^'([^']*)'/.exec(v);
  return m ? (m[1] ?? m[2]) : v.replace(/(^|\s)#.*$/, "").trim();
};
const depth = (line: string) => line.length - line.trimStart().length;

/** A YAML file as keys, items and their text, with its block scalars: all a CI file needs here. */
function yamlNodes(text: string): Node[] {
  const root: Node = { key: "", value: "", indent: -1, parent: null, kids: [] };
  const all = [root];
  let top = root;
  const lines = text.split(/\r?\n/);
  const add = (key: string, indent: number) => {
    const item = key === "";
    // A list may be written at the indent of its key.
    while (top.parent && (top.indent > indent || (top.indent === indent && !(item && top.key))))
      top = top.parent;
    const node: Node = { key, value: "", indent, parent: top, kids: [] };
    top.kids.push(node);
    all.push(node);
    top = node;
  };
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].trim() || /^\s*#/.test(lines[i])) continue;
    let indent = depth(lines[i]);
    let rest = lines[i].trim();
    let opened = false;
    // Deeper than any real file is not one.
    for (let nested = 0; nested < 20 && /^-(\s|$)/.test(rest); nested += 1) {
      add("", indent);
      opened = true;
      const next = rest.slice(1).trimStart();
      indent += rest.length - next.length;
      rest = next;
    }
    if (!rest) continue;
    const m = /^("[^"]*"|'[^']*'|[^\s"'#{[:][^:]*):(?:\s+(.*))?$/.exec(rest);
    if (m) {
      add(unquoted(m[1]).trim() || "?", indent);
      rest = m[2] ?? "";
    } else if (!opened) {
      // A scalar that goes on in the next line.
      top.value = `${top.value} ${rest}`.trim();
      continue;
    }
    const block = /^([|>])[-+0-9]*\s*(#.*)?$/.exec(rest);
    if (!block) {
      top.value = unquoted(rest);
      continue;
    }
    const inside: string[] = [];
    while (i + 1 < lines.length && (!lines[i + 1].trim() || depth(lines[i + 1]) > top.indent)) {
      i += 1;
      inside.push(lines[i].trim());
    }
    top.value = inside.join(block[1] === "|" ? "\n" : " ");
  }
  return all;
}

const RUNS = new Set([
  "run",
  "script",
  "bash",
  "pwsh",
  "powershell",
  "before_script",
  "inlineScript",
]);

/** Whether a node is a command: what `run:` says, or an item of `script:`. */
function runs(node: Node): boolean {
  let at: Node | null = node;
  while (at && at.key === "") at = at.parent;
  return at !== null && RUNS.has(at.key);
}

/** What a step, a job or a stage says that lets the work go on, or keeps it from running. */
function looseSetting(provider: Provider, kids: readonly Node[]): string | null {
  for (const { key, value, kids: inside } of kids) {
    const said = `${key}: ${value}`;
    if (provider === "github") {
      if (key === "continue-on-error" && on(value)) return said;
      if (key === "if" && never(value)) return said;
    } else if (provider === "azure") {
      if (key === "continueOnError" && on(value)) return said;
      if (key === "condition" && never(value)) return said;
      if (key === "enabled" && /^false$/i.test(value)) return said;
    } else {
      if (key === "allow_failure") {
        if (on(value)) return said;
        const codes = inside.find((k) => k.key === "exit_codes");
        const listed = codes ? [codes.value, ...codes.kids.map((k) => k.value)].join(" ") : "";
        if (/(^|\D)1(\D|$)/.test(listed)) return "allow_failure: exit_codes: 1";
      }
      if (key === "when" && value === "never") return said;
      if (key === "rules" && inside.length) {
        const says = (rule: Node, k: string) => rule.kids.find((n) => n.key === k)?.value ?? "";
        if (inside.every((r) => says(r, "when") === "never" || never(says(r, "if"))))
          return "rules: when: never";
        if (inside.some((r) => on(says(r, "allow_failure")))) return "rules: allow_failure: true";
      }
    }
  }
  return null;
}

function yamlGates(provider: Provider, text: string, scripts: Record<string, string>): Gate[] {
  const gates: Gate[] = [];
  for (const node of yamlNodes(text)) {
    if (!node.value || !runs(node)) continue;
    let bash = provider === "gitlab";
    let setting: string | null = null;
    for (let at: Node | null = node.parent; at; at = at.parent) {
      setting ??= looseSetting(provider, at.kids);
      // GitHub's own `shell: bash` runs with pipefail; its default shell does not.
      if (provider === "github" && at.kids.some((k) => k.key === "shell" && k.value === "bash"))
        bash = true;
    }
    const gate = shellGate(node.value, scripts, { pipefail: bash, stops: provider !== "azure" });
    if (gate) gates.push({ loose: setting ?? gate.loose });
  }
  return gates;
}

// ── The Jenkinsfile ──────────────────────────────────────────────────────────

/** The gates of a Jenkinsfile: each string that runs one, with the blocks it is in. */
function jenkinsGates(text: string, scripts: Record<string, string>): Gate[] {
  interface Block {
    head: string;
    from: number;
    never: boolean;
  }
  const open: Block[] = [];
  const found: { gate: Gate; blocks: Block[] }[] = [];
  let head = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === "/" && (text[i + 1] === "/" || text[i + 1] === "*")) {
      const close = text[i + 1] === "/" ? "\n" : "*/";
      const end = text.indexOf(close, i + 2);
      if (end < 0) break;
      i = end + close.length - 1;
      head = i + 1;
    } else if (c === "'" || c === '"') {
      const quote = text.startsWith(c.repeat(3), i) ? c.repeat(3) : c;
      let end = i + quote.length;
      while (end < text.length && !text.startsWith(quote, end)) end += text[end] === "\\" ? 2 : 1;
      const gate = shellGate(text.slice(i + quote.length, end), scripts, {
        pipefail: false,
        stops: true,
      });
      if (gate) {
        const line = text.slice(end, end + 200).split("\n")[0];
        const forgiven = /\breturnStatus\s*:\s*true/.test(`${text.slice(head, i)}${line}`);
        found.push({
          gate: { loose: gate.loose ?? (forgiven ? "returnStatus: true" : null) },
          blocks: [...open],
        });
      }
      i = end + quote.length - 1;
    } else if (c === "{") {
      open.push({ head: text.slice(head, i).trim(), from: i + 1, never: false });
      head = i + 1;
    } else if (c === "}") {
      const block = open.pop();
      const stage = open[open.length - 1];
      if (block?.head === "when" && stage) {
        const body = text.slice(block.from, i).slice(0, 200);
        if (/^\s*expression\s*\{\s*(return\s+)?false\s*;?\s*\}\s*$/.test(body)) stage.never = true;
      }
      head = i + 1;
    } else if (c === "\n" || c === ";") {
      // `stage('x')` and its brace may be on two lines: only a finished statement starts another.
      if (text.slice(head, i).trim() && !/^\s*\{/.test(text.slice(i + 1, i + 80))) head = i + 1;
    }
  }
  return found.map(({ gate, blocks }) => {
    const catches = blocks
      .map((b) => /\b(catchError|warnError)\b/.exec(b.head)?.[1])
      .find((x) => x !== undefined);
    const setting = catches ?? (blocks.some((b) => b.never) ? "when: false" : null);
    return { loose: setting ?? gate.loose };
  });
}

// ── What changed ─────────────────────────────────────────────────────────────

function gatesIn(files: Files): Map<string, Gate[]> {
  let scripts: Record<string, string> = {};
  try {
    const found = Object.entries(JSON.parse(files.get("package.json") || "{}")?.scripts ?? {});
    scripts = Object.fromEntries(found.filter(([, v]) => typeof v === "string")) as typeof scripts;
  } catch {
    // A manifest that cannot be read calls no script.
  }
  const out = new Map<string, Gate[]>();
  for (const [rel, text] of files) {
    const provider = providerOf(rel);
    if (!provider) continue;
    const gates =
      provider === "jenkins" ? jenkinsGates(text, scripts) : yamlGates(provider, text, scripts);
    if (gates.length) out.set(rel, gates);
  }
  return out;
}

const blocking = (gates: readonly Gate[] = []) => gates.filter((g) => g.loose === null).length;
const loose = (gates: readonly Gate[] = []) => gates.flatMap((g) => g.loose ?? []);

/** The gates of the CI that stopped the work before, and do not now. */
export function ciGateChanges(before: Files, after: Files): ControlChange[] {
  const [was, is] = [gatesIn(before), gatesIn(after)];
  const weaker = (file: string, how: string[]): ControlChange => ({
    what: `the gate that ${file} runs no longer stops the work when it fails: \`${[...new Set(how)].join("`, `")}\``,
    file,
    weakens: true,
  });
  const out: ControlChange[] = [];
  for (const [file, gates] of [...is].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [x, y] = [was.get(file), gates];
    if (blocking(y) >= blocking(x) || loose(y).length <= loose(x).length) continue;
    const known = new Set(loose(x));
    const added = loose(y).filter((l) => !known.has(l));
    out.push(weaker(file, added.length ? added : loose(y)));
  }
  if (out.length) return out;

  const ran = [...was].filter(([, g]) => blocking(g) > 0).map(([f]) => f);
  if (!ran.length || [...is.values()].some((g) => blocking(g) > 0)) return [];
  const elsewhere = [...is].filter(([, g]) => loose(g).length > 0);
  if (elsewhere.length) return elsewhere.map(([f, g]) => weaker(f, loose(g)));
  return ran.sort().map((file) => ({
    what: `the gate was taken out of ${file}, and no CI file runs it`,
    file,
    weakens: true,
  }));
}

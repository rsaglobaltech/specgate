/**
 * The gate's findings for GitHub: a SARIF 2.1.0 log for code scanning and
 * workflow-command annotations for the pull request (REQ-892, issue #546).
 *
 * Code scanning refuses a result with no location, so a finding with no file
 * is placed on the `### Requirement:` line of the requirement it names, else
 * on `.specgate/gate.yaml`, the file that says what the gate requires.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import type { Diagnostic } from "../../packages/core/src/domain/Diagnostic";
import { findCliRoot } from "./project-root";

export const SARIF_SCHEMA = "https://json.schemastore.org/sarif-2.1.0.json";
const WAIVED = "gate_finding_waived";

interface Location {
  physicalLocation: {
    artifactLocation: { uri: string };
    region?: { startLine: number };
  };
}

export interface SarifLog {
  $schema: string;
  version: "2.1.0";
  runs: Array<{
    tool: {
      driver: {
        name: string;
        version: string;
        informationUri: string;
        rules: Array<{ id: string; shortDescription: { text: string } }>;
      };
    };
    results: Array<{
      ruleId: string;
      ruleIndex: number;
      level: "error" | "warning" | "note";
      message: { text: string };
      locations: Location[];
      suppressions?: Array<{ kind: "external"; justification: string }>;
    }>;
  }>;
}

/** A path as SARIF and GitHub want it: relative to the project, with forward slashes. */
function relative(projectDir: string, file: string): string {
  const abs = path.isAbsolute(file) ? file : path.join(projectDir, file);
  const rel = path.relative(projectDir, abs);
  return (rel.startsWith("..") ? file : rel).split(path.sep).join("/").replace(/^\.\//, "");
}

/** Where each requirement is declared: `### Requirement: REQ-NNN` in a capability's spec. */
function requirementLines(projectDir: string): Map<string, { uri: string; line: number }> {
  const out = new Map<string, { uri: string; line: number }>();
  const caps = path.join(projectDir, "docs", "specs", "capabilities");
  const specs = fs.existsSync(caps)
    ? fs
        .readdirSync(caps)
        .map((c) => path.join(caps, c, "spec.md"))
        .filter((f) => fs.existsSync(f))
    : [];
  const root = path.join(projectDir, "spec.md");
  if (fs.existsSync(root)) specs.push(root);
  for (const file of specs) {
    fs.readFileSync(file, "utf8")
      .split("\n")
      .forEach((text, i) => {
        const m = /^#{2,4}\s+(?:Requirement:\s*)?(REQ-\d+)\b/.exec(text);
        if (m && !out.has(m[1])) out.set(m[1], { uri: relative(projectDir, file), line: i + 1 });
      });
  }
  return out;
}

/** This CLI's version, for the SARIF driver; `0.0.0` when its package.json cannot be read. */
export function cliVersion(): string {
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(findCliRoot(__dirname), "package.json"), "utf8")
    );
    return String(pkg.version || "0.0.0");
  } catch {
    return "0.0.0";
  }
}

/** The gate's findings as one SARIF 2.1.0 run of the tool `specgate`. */
export function toSarif(
  findings: readonly Diagnostic[],
  opts: { projectDir: string; version: string }
): SarifLog {
  const lines = requirementLines(opts.projectDir);
  const rules: Array<{ id: string; shortDescription: { text: string } }> = [];
  const index = new Map<string, number>();
  const results = findings.map((f) => {
    if (!index.has(f.code)) {
      index.set(f.code, rules.length);
      rules.push({ id: f.code, shortDescription: { text: f.code.replace(/_/g, " ") } });
    }
    const req = /\bREQ-\d+\b/.exec(f.target || "")?.[0] || /\bREQ-\d+\b/.exec(f.message)?.[0];
    const at = f.file
      ? { uri: relative(opts.projectDir, f.file), line: f.line }
      : (req && lines.get(req)) || { uri: ".specgate/gate.yaml", line: undefined };
    const location: Location = {
      physicalLocation: {
        artifactLocation: { uri: at.uri },
        ...(at.line && at.line >= 1 ? { region: { startLine: at.line } } : {}),
      },
    };
    const level: "error" | "warning" | "note" =
      f.code === WAIVED ? "warning" : f.severity === "info" ? "note" : f.severity;
    return {
      ruleId: f.code,
      ruleIndex: index.get(f.code)!,
      level,
      message: { text: f.fix ? `${f.message}\nfix: ${f.fix}` : f.message },
      locations: [location],
      ...(f.code === WAIVED
        ? { suppressions: [{ kind: "external" as const, justification: f.message }] }
        : {}),
    };
  });
  return {
    $schema: SARIF_SCHEMA,
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "specgate",
            version: opts.version,
            informationUri: "https://github.com/rsaglobaltech/specgate",
            rules,
          },
        },
        results,
      },
    ],
  };
}

/** GitHub's escaping of a workflow command's message. */
const data = (s: string) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
/** And of its properties, where `:` and `,` separate. */
const prop = (s: string) => data(s).replace(/:/g, "%3A").replace(/,/g, "%2C");

/**
 * Each error and warning as a GitHub Actions annotation, on its file and line
 * when it has them; a note and a waived finding are not annotated.
 */
export function githubAnnotations(findings: readonly Diagnostic[], projectDir: string): string[] {
  return findings
    .filter((f) => (f.severity === "error" || f.severity === "warning") && f.code !== WAIVED)
    .map((f) => {
      const props = [
        ...(f.file ? [`file=${prop(relative(projectDir, f.file))}`] : []),
        ...(f.file && f.line ? [`line=${f.line}`] : []),
        `title=${prop(f.code)}`,
      ];
      return `::${f.severity} ${props.join(",")}::${data(f.message)}`;
    });
}

/** The findings of every stage and the verdicts, each once. */
export function uniqueFindings(groups: ReadonlyArray<readonly Diagnostic[]>): Diagnostic[] {
  const seen = new Set<string>();
  const out: Diagnostic[] = [];
  for (const f of groups.flat()) {
    const key = `${f.code}\u0000${f.message}\u0000${f.file || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

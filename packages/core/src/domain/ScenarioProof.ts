import type { SourceFile } from "./DerivedMatrix";
import { journeyTitles } from "./Journeys";
import { normalise } from "./ScenarioCoverage";
import { withoutCodeComments } from "./CodeComments";
import { withoutSkippedTests } from "./SkippedTests";

/**
 * Which scenarios of a requirement no test proves (honest-delivery REQ-977).
 *
 * A test proves a scenario by naming its `SCN` id, or its title when it has
 * none, in any test file. One that names only the requirement proves none of
 * them: "archived, unarchived, or its password changes" was delivered on a test
 * of the password that named the requirement alone. `ScenarioCoverage` stays silent there, for
 * projects that never named a scenario; a delivery is asked for each.
 */
export interface UnprovedScenario {
  /** `SCN-031b`, or "" when the scenario has no id. */
  readonly id: string;
  readonly title: string;
  readonly feature: string;
}

const SCENARIO =
  /^\s*(?:Scenario Outline|Scenario Template|Scenario|Example|Esquema del escenario|Escenario|Ejemplo)\s*:\s*(.*)$/;
const FEATURE = /^\s*(?:Feature|Característica|Caracteristica|Funcionalidad)\s*:/;

function scenariosOf(req: string, features: readonly SourceFile[]): UnprovedScenario[] {
  const out: UnprovedScenario[] = [];
  for (const f of features) {
    // REQ-552: a journey crosses requirements; it is none of them's own.
    const journeys = journeyTitles(f.source);
    let fileTags: string[] = [];
    let tags: string[] = [];
    for (const line of f.source.split(/\r?\n/)) {
      const text = line.trim();
      if (text.startsWith("@")) {
        tags.push(...text.split(/\s+/).filter((t) => t.startsWith("@")));
        continue;
      }
      if (FEATURE.test(line)) {
        fileTags = tags;
        tags = [];
        continue;
      }
      const m = SCENARIO.exec(line);
      if (m) {
        const all = [...fileTags, ...tags];
        const title = m[1].trim();
        if (all.includes(`@${req}`) && !journeys.has(title)) {
          const tagged = all.find((t) => /^@SCN-[\w.-]+$/.test(t));
          const id = tagged ? tagged.slice(1) : (/\bSCN-[A-Za-z0-9.]+/.exec(title)?.[0] ?? "");
          out.push({ id, title, feature: f.path });
        }
        tags = [];
      } else if (text && !text.startsWith("#")) tags = [];
    }
  }
  return out;
}

const names = (source: string, id: string) =>
  new RegExp(`(^|[^A-Za-z0-9])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`).test(
    source
  );

export function unprovedScenarios(
  requirement: string,
  sources: {
    readonly features: readonly SourceFile[];
    readonly tests: readonly SourceFile[];
    readonly links?: "strict";
  }
): UnprovedScenario[] {
  const scenarios = scenariosOf(requirement, sources.features);
  if (scenarios.length === 0) return [];
  const tests = sources.tests.map((t) => {
    const runs = withoutSkippedTests(t.path, t.source);
    return sources.links === "strict" ? withoutCodeComments(t.path, runs) : runs;
  });
  let flat: string[] | null = null;
  return scenarios.filter((s) => {
    if (s.id) return !tests.some((t) => names(t, s.id));
    flat ??= tests.map(normalise);
    const title = normalise(s.title);
    return !title || !flat.some((t) => t.includes(title));
  });
}

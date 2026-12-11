/**
 * Usage signals (issue #572, REQ-886 … REQ-889): each delivered scenario ships
 * with a usage event named after it, found in the code by its id.
 *
 * specgate never sees production: this checks only that the signal is wired
 * and named, the way a test is linked to a requirement by naming it. The team
 * lists its own calls (`posthog.capture(`, `analytics.track(`, an in-house
 * `track(`), so no analytics tool is assumed. Pure: the caller reads the
 * files, keeps test files out, and says which scenarios are delivered.
 */

import { codeAndText } from "./CodeComments";
import { type Diagnostic, error, info, warning } from "./Diagnostic";
import { matchesGlob } from "./WriteScope";

/** `usage_signal:` of `.specgate/gate.yaml`, as read. */
export interface UsageSignalPolicy {
  /** `true` fails the gate on a missing signal; `warn` reports it. */
  readonly required: "true" | "warn";
  readonly calls: readonly string[];
  readonly paths: readonly string[];
}

/** One delivered scenario to judge; `scenario` is null for a requirement with none. */
export interface UsageScenario {
  readonly requirement: string;
  readonly scenario: string | null;
  /** Its feature file and the scenario's line in it, when known. */
  readonly feature?: string;
  readonly line?: number;
  /** Tagged `@no-usage-signal`: the reason its description gives, "" when none. */
  readonly exempt?: { readonly reason: string };
  /** The requirement's code files (the matrix's code column): where to add the call. */
  readonly code?: readonly string[];
}

export interface UsageFile {
  readonly path: string;
  readonly source: string;
}

/** A listed call found in the code: where it starts, and its arguments as written. */
export interface UsageCall {
  readonly file: string;
  readonly line: number;
  readonly call: string;
  /** Up to the parenthesis that closes it, comments blanked, strings kept. */
  readonly args: string;
}

export type UsageState = "found" | "shared" | "exempt" | "missing";

export interface UsageOutcome {
  readonly requirement: string;
  readonly scenario: string | null;
  readonly state: UsageState;
  readonly file?: string;
  readonly line?: number;
  readonly call?: string;
  readonly reason?: string;
}

/** The tag that exempts a scenario. */
export const NO_USAGE_SIGNAL_TAG = "@no-usage-signal";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * `posthog.capture(` as a pattern over code: `?.` is `.`, white space and line
 * breaks may sit around each `.` and before `(`, and no identifier character
 * comes right before it — `myanalytics.track(` is not `analytics.track(`.
 */
function callPattern(call: string): RegExp | null {
  const bare = call
    .trim()
    .replace(/\?\./g, ".")
    .replace(/\s*\(\s*$/, "");
  if (!bare) return null;
  const parts = bare.split(/\s*\.\s*/).map(escape);
  return new RegExp(`(?<![A-Za-z0-9_$])${parts.join("\\s*\\??\\.\\s*")}\\s*\\(`, "g");
}

/** The listed calls in one file, in the order they are written. */
export function usageCalls(file: UsageFile, calls: readonly string[]): UsageCall[] {
  const { code, text } = codeAndText(file.path, file.source);
  const found: Array<UsageCall & { at: number }> = [];
  for (const call of calls) {
    const pattern = callPattern(call);
    if (!pattern) continue;
    for (let m = pattern.exec(code); m; m = pattern.exec(code)) {
      const open = m.index + m[0].length - 1;
      let depth = 1;
      let close = open + 1;
      for (; close < code.length && depth > 0; close += 1) {
        if (code[close] === "(") depth += 1;
        else if (code[close] === ")") depth -= 1;
      }
      found.push({
        at: m.index,
        file: file.path,
        line: lineAt(file.source, m.index),
        call: call.trim(),
        args: text.slice(open + 1, depth === 0 ? close - 1 : close),
      });
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ at: _at, ...c }) => c);
}

function lineAt(source: string, at: number): number {
  let line = 1;
  for (let i = 0; i < at; i += 1) if (source[i] === "\n") line += 1;
  return line;
}

/** `SCN-001a` as a whole token: not `SCN-001ab`, not `XSCN-001a`. */
function names(text: string, id: string): boolean {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(id)}(?![A-Za-z0-9])`).test(text);
}

/**
 * Each scenario's signal, and what the gate says of it. `enforced` is false
 * before the policy's `enforce_from`: a missing signal is then a warning.
 */
export function judgeUsageSignals(
  scenarios: readonly UsageScenario[],
  files: readonly UsageFile[],
  policy: UsageSignalPolicy,
  enforced = true
): { outcomes: UsageOutcome[]; diagnostics: Diagnostic[] } {
  const inPaths = files
    .filter((f) => policy.paths.some((p) => matchesGlob(f.path, p)))
    .sort((a, b) => a.path.localeCompare(b.path));
  const calls = inPaths.flatMap((f) => usageCalls(f, policy.calls));
  const first = (id: string) => calls.find((c) => names(c.args, id));
  const searched = `${policy.calls.map((c) => `\`${c}\``).join(", ")} under ${policy.paths
    .map((p) => `\`${p}\``)
    .join(", ")}`;
  const fails = policy.required === "true" && enforced;

  const outcomes: UsageOutcome[] = [];
  const diagnostics: Diagnostic[] = [];
  for (const s of scenarios) {
    const id = s.scenario || s.requirement;
    const who = s.scenario ? `${s.scenario} (${s.requirement})` : s.requirement;
    if (s.exempt) {
      const reason = s.exempt.reason.trim();
      outcomes.push({ requirement: s.requirement, scenario: s.scenario, state: "exempt", reason });
      const where = { target: id, ...(s.feature ? { file: s.feature } : {}), line: s.line };
      diagnostics.push(
        info(
          "usage_signal_exempt",
          `${who} is exempt from the usage signal (${NO_USAGE_SIGNAL_TAG}): ${reason || "no reason given"}.`,
          where
        )
      );
      if (!reason) {
        diagnostics.push(
          warning(
            "usage_signal_exempt_no_reason",
            `${who} is tagged ${NO_USAGE_SIGNAL_TAG} and does not say why it has nothing to observe.`,
            {
              ...where,
              fix: `Write the reason in the scenario's description, the lines under its title${s.feature ? ` in ${s.feature}` : ""}.`,
            }
          )
        );
      }
      continue;
    }
    const own = s.scenario ? first(s.scenario) : undefined;
    const shared = own ? undefined : first(s.requirement);
    const hit = own || shared;
    if (hit) {
      const state: UsageState = own || !s.scenario ? "found" : "shared";
      outcomes.push({
        requirement: s.requirement,
        scenario: s.scenario,
        state,
        file: hit.file,
        line: hit.line,
        call: hit.call,
      });
      diagnostics.push(
        state === "found"
          ? info(
              "usage_signal_found",
              `${who} emits its usage signal at ${hit.file}:${hit.line} (\`${hit.call}\`).`,
              { target: id, file: hit.file, line: hit.line }
            )
          : info(
              "usage_signal_shared",
              `${who} shares ${s.requirement}'s signal at ${hit.file}:${hit.line} (\`${hit.call}\`) with the requirement's other scenarios.`,
              { target: id, file: hit.file, line: hit.line }
            )
      );
      continue;
    }
    outcomes.push({ requirement: s.requirement, scenario: s.scenario, state: "missing" });
    const touch = (s.code || []).find((f) => policy.paths.some((p) => matchesGlob(f, p)));
    const example = `${policy.calls[0].trim().replace(/\(\s*$/, "")}("${id}", …)`;
    const d = {
      target: id,
      ...(touch ? { file: touch } : {}),
      fix:
        `Emit the event where the behaviour happens, naming the scenario — e.g. \`${example}\`${touch ? ` in ${touch}` : ""} — ` +
        `or tag the scenario ${NO_USAGE_SIGNAL_TAG} with the reason in its description when there is nothing to observe.`,
    };
    const message = `${who} is delivered and has no usage signal: no call of ${searched} names ${
      s.scenario ? `${s.scenario} or ${s.requirement}` : s.requirement
    }.`;
    diagnostics.push(
      fails
        ? error("usage_signal_missing", message, d)
        : warning("usage_signal_missing", message, d)
    );
  }

  const count = (state: UsageState) => outcomes.filter((o) => o.state === state).length;
  diagnostics.push(
    info(
      "usage_signal_summary",
      `Usage signal (${policy.required === "true" ? "required" : "warn"}): ${count("found")} found, ${count("shared")} shared, ${count("exempt")} exempt, ${count("missing")} missing — ${searched}.`,
      { target: "usage_signal" }
    )
  );
  return { outcomes, diagnostics };
}

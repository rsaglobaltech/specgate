import { ONE_VOICE } from "./HarnessRules";

export interface PromptRequirement {
  requirement: string;
  scenarioId?: string;
  scenario_id?: string;
  category?: string;
  featureFile?: string;
  feature_file?: string;
  testArtifact?: string;
  test_artifact?: string;
  technicalArtifact?: string;
  technical_artifact?: string;
  status?: string;
  [key: string]: any;
}

/** prompt-profiles REQ-870: `guided` is the prompt as it always was; `lean` keeps the hard rules only. */
export const PROMPT_PROFILES = ["guided", "lean"] as const;
export type PromptProfile = (typeof PROMPT_PROFILES)[number];

/** REQ-856: who the prompt is for — the implementer, or an agent that only judges the work. */
export type PromptRole = "implement" | "review" | "adversary";

export interface PromptOptions {
  /** REQ-856: the agent's job; `implement` when absent. */
  role?: PromptRole;
  /** REQ-870: which prompt the agent is given; absent is `guided`. */
  profile?: PromptProfile;
  /** REQ-853: the command the gate runs the tests with, named in place of the project rules' own. */
  testCmd?: string;
  /**
   * The project's e2e folder, when this requirement's actor uses a screen and
   * the gate will look there for a test that names it (REQ-199).
   */
  e2eDir?: string;
  promptPrefix?: string;
  /** REQ-858: what this session may use, stated so the agent can pace itself. */
  limits?: {
    /** How long this session may run, and the setting that sets it. */
    seconds: number;
    setting: string;
    attempt: number;
    maxAttempts: number;
    maxCostUsd?: number;
    spentUsd?: number;
    maxTokens?: number;
    tokens?: number;
  };

  hint?: string;
  previousFailure?: string;
  /**
   * feedback-files REQ-863: where `previousFailure` is written whole, in the
   * worktree, when it is too long to show whole (`feedbackFitsInline`).
   */
  previousFailureFile?: string;
  /** What an advisory reviewer said about the previous attempt. */
  reviewFindings?: string;
  /** REQ-863: where `reviewFindings` is written whole, when it is too long to show. */
  reviewFindingsFile?: string;
  attempt?: number;
  maxAttempts?: number;
  featureContent?: string | null;
  aiRulesContent?: string | null;
  /** Which file the rules came from: AGENTS.md, or a legacy AI_RULES.md. */
  rulesFile?: string;
  stageRules?: string[];
  /** `docs/specs/decision-rights.md`, when the project has one (REQ-547). */
  decisionRights?: string | null;
  /** Ask the use case to look one up. `precedent` is what it found. */
  withPrecedents?: boolean;
  /**
   * An already-accepted requirement to show as an example (D2, opt-in).
   *
   * Everything else in this prompt is normative — it says what must be true.
   * This is the one part that says what "done, and accepted, here" looks like.
   */
  precedent?: {
    requirementId: string;
    testArtifact?: string;
    testExcerpt?: string;
    technicalArtifact?: string;
    technicalExcerpt?: string;
  } | null;
  /**
   * The `## REQ-NNN` section from `spec.md`.
   *
   * Without it the prompt said `# Implement REQ-002`, listed every fact as
   * `-`, and asked the agent to "create it from the requirement" — with the
   * requirement nowhere in the prompt. A cold evaluator: *"the loop doesn't
   * close on a brownfield adopt"*. It could not: there was nothing to read.
   */
  requirementText?: string;
  /** The requirement's other scenarios, beyond the one on this row. */
  otherScenarios?: Array<{ path: string; content: string }>;
}

/** REQ-870: the Definition of done's hard rules under the lean profile. */
const LEAN_DONE = [
  "Do not modify `spec.md`, `AGENTS.md`, `AI_RULES.md` or an existing `features/**/*.feature`; creating a missing feature file is allowed.",
  "The gate runs `validate . --strict` and the test command; both must pass.",
  "Leave the change's `tasks.md` as it is.",
];

export class AgentPrompt {
  public static build(req: PromptRequirement, opts: PromptOptions = {}): string {
    const parts: string[] = [];

    if (opts.promptPrefix && String(opts.promptPrefix).trim()) {
      parts.push(String(opts.promptPrefix).trimEnd());
      parts.push("---");
    }

    const role: PromptRole = opts.role || "implement";
    const judging = role !== "implement";
    // REQ-856: an agent that judges is told its own job first, not the implementer's.
    if (role === "review")
      parts.push(
        `# Review ${req.requirement}\n\n` +
          `You are reviewing work on one requirement — **${req.requirement}** — in a ` +
          `spec-driven project, against its statement, its scenarios and the project's rules ` +
          `below. You do not implement it. Change no file: the harness puts the worktree back ` +
          `as it was after you. Your task says what to return.`
      );
    else if (role === "adversary")
      parts.push(
        `# Try to break ${req.requirement}\n\n` +
          `You are testing someone else's implementation of one requirement — ` +
          `**${req.requirement}** — in a spec-driven project, against its statement, its ` +
          `scenarios and the project's rules below. You do not implement it or fix it. What ` +
          `you write is run once and then removed. Your task says what to write.`
      );
    else
      parts.push(
        `# Implement ${req.requirement}\n\n` +
          `You are a coding agent working inside a spec-driven project. Implement ` +
          `exactly one requirement — **${req.requirement}** — following the project's ` +
          `existing conventions. Keep to the files this requirement needs, with one ` +
          // REQ-855: the gate runs the whole suite; an unconditional "do not touch" cost every model an attempt.
          `exception: the gate runs the whole test suite, so a test of a requirement delivered ` +
          `before that is red is repaired in that requirement's code, within this attempt — ` +
          `never by changing that test or the specification.`
      );

    const field = (camel: string, snake: string) => {
      const val = req[camel] !== undefined ? req[camel] : req[snake];
      return val === null || val === undefined ? "" : val;
    };

    const facts = [
      `- Requirement: ${req.requirement}`,
      `- Scenario ID: ${field("scenarioId", "scenario_id") || "(none)"}`,
      `- plan category: ${req.category || ""}`,
      `- Feature file: ${field("featureFile", "feature_file") || "(none declared)"}`,
      `- Test artifact (write this first — TDD): ${field("testArtifact", "test_artifact") || "(none declared)"}`,
      `- Production artifact: ${field("technicalArtifact", "technical_artifact") || "(none declared)"}`,
      `- Current status: ${req.status || "(none)"}`,
      ...(opts.e2eDir
        ? [
            `- Screen requirement: its actor uses a screen, so the gate also needs an end-to-end test under \`${opts.e2eDir}\` whose name or content says ${req.requirement} — a use case and a unit test alone do not pass.`,
          ]
        : []),
    ].join("\n");
    // REQ-198: a modified requirement already has a test and code, for its old text.
    if (req.category === "NEEDS_REWORK" && !judging) {
      parts.push(
        AgentPrompt.section(
          "This requirement changed",
          "An open change modified this requirement: its tests and code exist, but for the old text. " +
            "Bring the tests to the requirement and scenarios below first — they must fail against the " +
            "current behaviour — then change the code until they pass. Do not leave a test that only " +
            "checks the old behaviour."
        )
      );
    }
    // Before the facts, because it is the thing being implemented and the facts
    // are only pointers to where it goes.
    if (opts.requirementText && String(opts.requirementText).trim()) {
      parts.push(AgentPrompt.section("The requirement", String(opts.requirementText).trimEnd()));
    } else {
      parts.push(
        AgentPrompt.section(
          "The requirement (spec.md)",
          `\`spec.md\` has no \`## ${req.requirement}\` section, so this prompt cannot ` +
            `tell you what ${req.requirement} requires.\n\n` +
            `Do not guess. Stop and report that the requirement has no text — an ` +
            `implementation invented from a table row is worse than no implementation, ` +
            `because the matrix will then claim it is covered.`
        )
      );
    }

    parts.push(AgentPrompt.section("Requirement facts", facts));

    if (opts.hint) {
      parts.push(AgentPrompt.section(judging ? "Your task" : "Suggested approach", opts.hint));
    }

    // `req add` writes `-` in the Feature file column by design, and this used
    // to render it as a filename: "The feature file `-` does not exist yet.
    // Create it." Every requirement made the documented way hit that, and an
    // evaluator stopped rather than pay an agent to find out what a file named
    // `-` was supposed to be.
    const rawFeature = String(field("featureFile", "feature_file") || "")
      .replace(/^`|`$/g, "")
      .trim();
    const featureRel = rawFeature === "-" ? "" : rawFeature;
    const featureUndeclared = rawFeature === "" || rawFeature === "-";

    if (featureRel) {
      if (opts.featureContent) {
        parts.push(
          AgentPrompt.section(
            `Gherkin scenario (${featureRel})`,
            "```gherkin\n" + opts.featureContent.trimEnd() + "\n```"
          )
        );
      } else {
        parts.push(
          AgentPrompt.section(
            "Gherkin scenario",
            `The feature file \`${featureRel}\` does not exist yet. Create it from the ` +
              `requirement before writing code.`
          )
        );
      }
    } else if (featureUndeclared) {
      parts.push(
        AgentPrompt.section(
          "Gherkin scenario",
          `This requirement declares no feature file — the matrix cell is empty.\n\n` +
            `Write the scenario first, as \`features/<area>/<behaviour>.feature\`, tagged ` +
            `\`@${req.requirement}\` and \`@${
              field("scenarioId", "scenario_id") || "SCN-NNN"
            }\` above its \`Scenario:\` line. The tag is the link on a generated matrix; on a ` +
            `hand-kept one, record it:\n\n` +
            `    specgate req link ${req.requirement} --feature <path>\n\n` +
            `Creating a file that does not exist is not editing the contract — the ` +
            `rule below is about changing scenarios that are already there.`
        )
      );
    }

    for (const other of opts.otherScenarios || []) {
      parts.push(
        AgentPrompt.section(
          `Another scenario of this requirement (${other.path})`,
          "```gherkin\n" + other.content.trimEnd() + "\n```"
        )
      );
    }

    if (opts.aiRulesContent) {
      parts.push(
        AgentPrompt.section(
          `Project rules (${opts.rulesFile || "AGENTS.md"} — non-negotiable)`,
          // REQ-853: the agent's tool may show it AGENTS.md whole; the prompt says which voice wins.
          (/AGENTS\.md/.test(opts.rulesFile || "AGENTS.md") ? `${ONE_VOICE}\n\n` : "") +
            opts.aiRulesContent.trimEnd()
        )
      );
    }

    if (opts.decisionRights && opts.decisionRights.trim()) {
      parts.push(
        AgentPrompt.section(
          "Decision rights (docs/specs/decision-rights.md — checked against your diff)",
          opts.decisionRights.trimEnd() +
            "\n\nA decision marked `ask` is not yours to take: do not add a dependency, a " +
            "migration or a public API operation it covers. If the requirement cannot be met " +
            "without one, ask instead — `specgate ask " +
            String(req.requirement) +
            ' "<what you need, and why>"`. An attempt that takes it fails.'
        )
      );
    }

    if (opts.precedent && (opts.precedent.testExcerpt || opts.precedent.technicalExcerpt)) {
      const p = opts.precedent;
      const body: string[] = [
        `${p.requirementId} was accepted in this same bounded context. Match its ` +
          `structure, naming and test style — this is what "done" looks like here.`,
        "",
      ];
      if (p.testExcerpt) {
        body.push(`**Its test — \`${p.testArtifact}\`**`, "", "```", p.testExcerpt, "```", "");
      }
      if (p.technicalExcerpt) {
        body.push(
          `**Its implementation — \`${p.technicalArtifact}\`**`,
          "",
          "```",
          p.technicalExcerpt,
          "```",
          ""
        );
      }
      // Named a precedent, not a rule: the agent must not conclude that copying
      // it satisfies a different requirement.
      body.push(
        "This is an example of *shape*, not of behaviour. Your requirement is the " +
          "one above; do not copy its assertions."
      );
      parts.push(
        AgentPrompt.section("Precedent — an accepted requirement nearby", body.join("\n"))
      );
    }

    const baseRules = opts.stageRules || [
      "Write the test first against the technical artifact path declared in the requirement.",
      "Run the project test command; verify the test fails for the expected reason.",
      "Implement the requirement; verify the test passes.",
    ];

    const doneRules = [
      ...baseRules,
      "**Do not modify** `spec.md`, `AGENTS.md` (or `AI_RULES.md`), or any existing `features/**/*.feature` — " +
        "they are the contract you are being judged against. Creating a feature file that " +
        "does not exist yet is not modifying one, and the gate allows it: an agent asked " +
        "to write a missing scenario is not being asked to break this rule.",
      "The harness will run `validate . --strict` and the project test command. Both must pass.",
      // REQ-375: an agent that ticked its task was refused as editing the contract.
      "The harness ticks this requirement's tasks in the change's `tasks.md` itself once it is " +
        "delivered: leave that file as it is.",
    ];
    // REQ-870: lean states the same hard rules, one line each, without the reasons.
    if (opts.profile === "lean") doneRules.splice(baseRules.length, Infinity, ...LEAN_DONE);
    if (!judging)
      parts.push(
        AgentPrompt.section(
          "Definition of done",
          doneRules.map((r, i) => `${i + 1}. ${r}`).join("\n")
        )
      );

    if (opts.limits)
      parts.push(AgentPrompt.section("Your limits", AgentPrompt.limitLines(opts.limits)));

    // REQ-856: the advisory reviewer reads why the previous attempt failed, as context, not as orders.
    if (opts.previousFailure && judging) {
      parts.push(
        AgentPrompt.section(
          `Why the gate rejected the previous attempt (attempt ${(opts.attempt || 2) - 1}` +
            `${opts.maxAttempts ? ` of ${opts.maxAttempts}` : ""})`,
          "```\n" + String(opts.previousFailure).trim().slice(-4000) + "\n```"
        )
      );
    }

    if (opts.previousFailure && !judging) {
      parts.push(
        AgentPrompt.section(
          `Previous attempt failed (attempt ${(opts.attempt || 2) - 1}` +
            `${opts.maxAttempts ? ` of ${opts.maxAttempts}` : ""})`,
          "The gate rejected the last attempt. Fix the specific failure below — do not " +
            "start over.\n\n" +
            handedOver(opts.previousFailure, opts.previousFailureFile, "The gate's full output")
        )
      );
    }

    if (opts.reviewFindings && !judging) {
      parts.push(
        AgentPrompt.section(
          "Reviewer findings",
          "A reviewer read the previous attempt and reported the following. These are " +
            "advice, not a verdict: the gate decides, and a finding it does not care " +
            "about must not send you off-spec.\n\n" +
            handedOver(opts.reviewFindings, opts.reviewFindingsFile, "The reviewer's full findings")
        )
      );
    }

    return parts.join("\n");
  }

  /** REQ-858: the session's time, the attempt, and each budget that is set. */
  private static limitLines(l: NonNullable<PromptOptions["limits"]>): string {
    const lines = [
      `- Time: this session is stopped after ${l.seconds} seconds (\`${l.setting}\`), with everything it started.`,
      `- Attempt ${l.attempt} of ${l.maxAttempts}: the gate decides each one; when it rejects one, the next starts from its reasons.`,
    ];
    if (typeof l.maxCostUsd === "number")
      lines.push(
        `- Cost: $${l.maxCostUsd.toFixed(2)} for this requirement (\`max_cost_usd\`), ` +
          `$${(l.spentUsd || 0).toFixed(2)} spent before this session; no session starts once it is reached.`
      );
    if (typeof l.maxTokens === "number")
      lines.push(
        `- Tokens: ${l.maxTokens} for this requirement (\`max_tokens\`), ` +
          `${l.tokens || 0} used before this session; no session starts once it is reached.`
      );
    return lines.join("\n");
  }

  private static section(title: string, body: string): string {
    return `## ${title}\n\n${body}\n`;
  }
}

/** feedback-files REQ-863: the longest text the prompt shows whole. */
export const FEEDBACK_INLINE_LINES = 60;
export const FEEDBACK_INLINE_CHARS = 4000;
/** How much of a longer text the prompt shows, from its start: where the first error is. */
const FEEDBACK_HEAD_LINES = 40;

/** True when `text` is short enough to show whole in the prompt. */
export function feedbackFitsInline(text: string): boolean {
  const t = String(text || "").trim();
  return t.length <= FEEDBACK_INLINE_CHARS && t.split("\n").length <= FEEDBACK_INLINE_LINES;
}

/**
 * The first line that points at a place in the code, `path.ext:line`: on a long
 * output, usually the error that matters.
 */
export function firstLocatedLine(text: string): string | undefined {
  const located = /(?:^|[\s("'`])[\w@./\\-]*\w\.[A-Za-z]{1,6}:\d+/;
  const line = String(text || "")
    .split("\n")
    .find((l) => located.test(l));
  return line === undefined ? undefined : line.trim().slice(0, 300);
}

/**
 * REQ-863: a text handed to the next attempt. Short, it is shown whole. Long and
 * written to `file`, the prompt names the file, its length and the first line
 * that points at the code, and shows its first lines: the agent reads or greps
 * the rest. Long with no file (the write failed), the old tail is kept, so a
 * failed write never leaves the agent with less than before.
 */
function handedOver(text: string, file: string | undefined, what: string): string {
  const t = String(text || "").trim();
  const fence = (body: string) => "```\n" + body + "\n```";
  if (feedbackFitsInline(t)) return fence(t);
  if (!file) return fence(t.slice(-FEEDBACK_INLINE_CHARS));
  const lines = t.split("\n");
  const located = firstLocatedLine(t);
  const head = lines.slice(0, FEEDBACK_HEAD_LINES).join("\n").slice(0, FEEDBACK_INLINE_CHARS);
  return (
    `${what}, ${lines.length} lines, is in \`${file}\`: read it, or search it, for what ` +
    "you need — below are only its first lines." +
    (located ? ` The first line that points at the code:\n\n    ${located}` : "") +
    "\n\n" +
    fence(head)
  );
}

/**
 * harness-prompt-one-voice REQ-853 (#584): what of AGENTS.md the harness quotes
 * to an agent. Specgate's generated block describes a person's interactive
 * session — status, propose, check, apply, archive, commits with the ticket key —
 * which the harness runs itself and its Definition of done forbids. Quoted
 * whole, the prompt told the agent both. Pure.
 */

// Found with indexOf, not a pattern: AGENTS.md is a project's text, and a pattern over it may backtrack (CodeQL js/polynomial-redos).
const BEGIN = "<!-- specgate:begin";
const CLOSE = "-->";
const END = "<!-- specgate:end -->";

/** The block's sections the harness runs in the agent's place, by their headings. */
const INTERACTIVE = [/^## Work\s*$/, /^## From a brief\b/];

/** The generated line that names the project's test command (templates' STACK_RULES). */
const TEST_LINE = /^- The test command is `[^`\n]*`\.[ \t]*$/m;

/** What the prompt says before the quoted rules, since the agent's tool may show it AGENTS.md whole. */
export const ONE_VOICE =
  "From AGENTS.md, which your tool may also show you in full. Where it describes Specgate's " +
  "workflow (`specgate status`, `propose`, `check`, `apply`, `archive`, how commits are written), " +
  "the harness runs it in this run: the Definition of done below says what is yours.";

/**
 * AGENTS.md as the harness quotes it: the team's text untouched; from
 * Specgate's block, its heading lines, its "Never" and its project rules, with
 * the test command the gate runs when one is given. With no block, the file.
 */
export function rulesForHarness(agentsMd: string, testCmd?: string): string {
  const begin = agentsMd.indexOf(BEGIN);
  const close = begin < 0 ? -1 : agentsMd.indexOf(CLOSE, begin + BEGIN.length);
  const endAt = close < 0 ? -1 : agentsMd.indexOf(END, close);
  if (begin < 0 || close < 0 || endAt < 0) return agentsMd;
  const from = close + CLOSE.length;
  const block = agentsMd.slice(from, endAt);
  const sections = block.split(/\n(?=## )/);
  let kept = sections.filter((s) => !INTERACTIVE.some((h) => h.test(s.split("\n")[0]!))).join("\n");
  if (testCmd && testCmd.trim())
    kept = kept.replace(TEST_LINE, `- The test command is \`${testCmd}\`.`);
  return agentsMd.slice(0, from) + withOneNewline(kept) + agentsMd.slice(endAt);
}

/** prompt-profiles REQ-870: the block's sections the lean profile quotes; the rest is Specgate explaining itself. */
const LEAN_KEPT = [/^## Never\s*$/, /^## Project rules\s*$/];

/**
 * REQ-870: AGENTS.md as the lean profile quotes it — the team's text untouched;
 * from Specgate's block only its `## Never` and `## Project rules`. With no
 * block, the file.
 */
export function leanRules(agentsMd: string): string {
  const begin = agentsMd.indexOf(BEGIN);
  const close = begin < 0 ? -1 : agentsMd.indexOf(CLOSE, begin + BEGIN.length);
  const endAt = close < 0 ? -1 : agentsMd.indexOf(END, close);
  if (begin < 0 || close < 0 || endAt < 0) return agentsMd;
  const from = close + CLOSE.length;
  const sections = agentsMd.slice(from, endAt).split(/\n(?=## )/);
  const kept = sections
    .filter((s) => LEAN_KEPT.some((h) => h.test(s.split("\n")[0]!)))
    // The header the Never list points "above" to is not quoted: the pointer goes with it.
    .map((s) =>
      withOneNewline(
        s.replace("If Stack or Testing above is TBD", "If the stack or testing is TBD")
      )
    )
    .join("\n");
  return `${agentsMd.slice(0, from)}\n${kept}${agentsMd.slice(endAt)}`;
}

/** `text` ending in exactly one newline. */
function withOneNewline(text: string): string {
  let end = text.length;
  while (end > 0 && text[end - 1] === "\n") end--;
  return `${text.slice(0, end)}\n`;
}

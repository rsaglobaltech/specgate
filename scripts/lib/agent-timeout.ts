/**
 * agent-deadlines REQ-857 (#588): how long an agent specgate starts outside
 * the harness may run — to draft a change, a ticket, a reverse-engineered
 * spec, or for `change author`. The harness has `timeouts.agent`; these share
 * one variable, since a hung agent is rare and they all run the same way.
 */

/** The variable that sets the limit, in seconds. */
export const AGENT_TIMEOUT_VAR = "SPECGATE_AGENT_TIMEOUT";

/** The limit when the variable is unset: the harness's own default per session. */
export const DEFAULT_AGENT_TIMEOUT_S = 1200;

/** The limit, in seconds: the variable when it is a positive number, else the default. */
export function agentTimeoutSeconds(env: NodeJS.ProcessEnv = process.env): number {
  const n = Number(env[AGENT_TIMEOUT_VAR]);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_AGENT_TIMEOUT_S;
}

/** What is said when an agent was ended at its limit, after "The agent ". */
export function timedOutMessage(seconds: number): string {
  return (
    `was stopped at its ${seconds} s limit, with everything it started; ` +
    `raise the limit with ${AGENT_TIMEOUT_VAR}=<seconds>`
  );
}

#!/usr/bin/env node
import { CliCommand } from "./cli/commands/change/ChangeCommand";
import { DraftCommand } from "./cli/commands/spec/DraftCommand";
import { TicketCommand } from "./cli/commands/change/TicketCommand";
import { proposeUseCases } from "./cli/commands/spec/UseCasesCommand";
import { ProposeModelCommand } from "./cli/commands/spec/ProposeModelCommand";

/**
 * `specgate propose` — the first of the daily verbs (ADR-0035). An idea opens
 * a change, as `change new` does; `--from-brief` drafts the next module of
 * docs/brief.md, as `draft` does; `--from-model` starts from a DDD workshop's
 * boards; `--from-ticket` takes a Jira ticket as the source text (ADR-0039).
 */
export function propose(argv: string[]): void {
  // REQ-636: the use cases of requirements delivered before the catalog was kept.
  if (argv.includes("--use-cases")) {
    proposeUseCases(argv.filter((a) => a !== "--use-cases"));
    return;
  }
  if (argv.includes("--from-ticket")) {
    void new TicketCommand(argv).execute();
    return;
  }
  // REQ-657: a DDD workshop's boards imported, then their first module drafted.
  if (argv.includes("--from-model")) {
    new ProposeModelCommand(argv.filter((a) => a !== "--from-model")).execute();
    return;
  }
  if (argv.includes("--from-brief")) {
    new DraftCommand(
      argv.filter((a) => a !== "--from-brief"),
      "propose --from-brief"
    ).execute();
    return;
  }
  new CliCommand(["new", ...argv], "propose").execute();
}

if (require.main === module) propose(process.argv.slice(2));

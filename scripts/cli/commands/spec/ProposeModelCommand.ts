import { BaseCommand } from "../../../lib/command";
import { agentIo, wantsJson, type AgentIo } from "../../../lib/agent";
import { error, type Diagnostic } from "../../../lib/diagnostics";
import { resolveProjectDir } from "../../../lib/project-root";
import * as ui from "../../../lib/ui";
import { importWorkshop, type WorkshopImport } from "../../../draft/workshop-import";
import { writeImport } from "./BriefImportCommand";
import { DraftCommand } from "./DraftCommand";

const SHAPE = { import: null, draft: null };
const NEXT = "specgate propose --from-brief";

/** The flags handed to the draft as they are, each with its value. */
const DRAFT_FLAGS = ["--agent", "--profile", "--reserve"];

/**
 * `specgate propose --from-model <folder | board.json…>` (REQ-657, REQ-1014 …
 * REQ-1016): a DDD workshop's boards imported, then their first module drafted.
 */
export class ProposeModelCommand extends BaseCommand {
  public execute(): void {
    const argv = this.args;
    if (argv.includes("--help") || argv.includes("-h")) {
      process.stdout.write(USAGE);
      return;
    }
    const io: AgentIo = agentIo(wantsJson(argv));
    const files: string[] = [];
    const draft: string[] = [];
    let dir = ".";
    let brief: string | undefined;
    const wrong = (d: Diagnostic) => io.usage(SHAPE, [d]);
    for (let i = 0; i < argv.length; i += 1) {
      const a = argv[i];
      if (a === "--json") continue;
      if (!a.startsWith("-")) {
        files.push(a);
        continue;
      }
      const known = ["--project-dir", "--brief", ...DRAFT_FLAGS].includes(a);
      const value = argv[++i];
      if (!known || value === undefined)
        wrong(
          error(
            known ? "missing_argument" : "unknown_flag",
            known ? `${a} needs a value.` : `Unknown flag for propose --from-model: ${a}`,
            { fix: "specgate propose --from-model --help" }
          )
        );
      else if (a === "--project-dir") dir = value;
      else if (a === "--brief") brief = value;
      else draft.push(a, value);
    }
    if (files.length === 0)
      wrong(
        error("missing_argument", "propose --from-model needs the workshop's boards.", {
          fix: "Export each board from DDD Toolbox (Save as…), then: specgate propose --from-model <their folder>",
        })
      );
    let project = "";
    try {
      project = resolveProjectDir(dir);
    } catch (err) {
      wrong(
        error("project_not_found", (err as Error).message, {
          fix: "Run from inside a spec-driven project, or pass --project-dir.",
        })
      );
    }
    let imported: WorkshopImport;
    try {
      imported = importWorkshop(project, files, brief);
    } catch (err) {
      return io.fail(SHAPE, [
        error("brief_import_unreadable", (err as Error).message, {
          fix: "Export the boards from DDD Toolbox with Save as…, then name those files or their folder.",
        }),
      ]);
    }
    if (!io.json) writeImport(imported);
    const [first, ...later] = imported.added;
    if (!first) {
      io.emit({ ...SHAPE, import: imported, next: NEXT }, () =>
        process.stdout.write(
          "  Every context was already a module of the brief: the models were written again, no draft was touched.\n" +
            `\n  ${ui.next(NEXT, "where each module stands, and which to draft next")}\n`
        )
      );
      return;
    }
    if (!io.json && later.length)
      process.stdout.write(
        `  Then: ${later.map((m) => `specgate propose --from-brief ${m}`).join(" · ")}\n`
      );
    new DraftCommand(
      [
        first,
        ...draft,
        "--project-dir",
        project,
        ...(brief ? ["--brief", brief] : []),
        ...(io.json ? ["--json"] : []),
      ],
      "propose --from-brief",
      { import: imported }
    ).execute();
  }
}

const USAGE = `Usage:
  specgate propose --from-model <boards folder | board.json…> [--agent <cmd> | --profile <name>]
                   [--reserve <n>] [--brief <file>] [--project-dir <path>] [--json]

From a DDD workshop to a draft. The boards are the files DDD Toolbox saves (Save as…):
Domain Storytelling, Event Storming and Bounded Context Canvas.

  1. Each bounded context becomes a model, docs/brief/models/<context>.yaml, and a
     module of docs/brief.md. Every line the brief had is kept.
  2. The first new module is drafted, by your agent with --agent "claude -p".
  3. The other modules: specgate propose --from-brief <module>.

Run it again when the boards change: the models are written again, no draft is touched.
Only the import, with no draft: specgate brief import. Guide: docs/domain-language.md
`;

/**
 * What the server lists, and the two tools that open the rest (lean-mcp-help
 * REQ-865 … REQ-867, #589).
 *
 * Listing every tool cost 67 tools and 17,236 bytes of JSON in every session,
 * before the person's first message, and the compatibility runs recorded no
 * call at all. The server now lists the daily loop's few and two tools that
 * open everything else; every tool stays callable by its own name, because
 * the names are in the public contract (`mcp:<tool>` in contract/surface.json).
 *
 * Written by hand: `tools.ts` is generated from the command surface and stays
 * its exact image, so the meta tools live here and not in `TOOLS`.
 */
import { TOOLS, type ITool } from "./tools";

/** The tools `tools/list` names, in this order, unless `SPECGATE_MCP_TOOLS=all`. */
export const LISTED: readonly string[] = [
  "specgate_status",
  "specgate_change_instructions",
  "specgate_check",
  "mark_requirement_done",
  "read_spec",
  "specgate_describe",
  "specgate_call",
];

/** The byte budget of `tools/list` (REQ-865): its JSON result, measured by a test. */
export const LIST_BUDGET_BYTES = 4096;

/** Where a call came through, for SPECGATE_MCP_LOG. */
export interface CallRoute {
  tool: ITool | undefined;
  /** The tool that ran: the target of a `specgate_call`, else the name asked for. */
  name: string;
  via?: string;
  /** Whether a tool by that name exists. */
  known: boolean;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

/** The first sentence of a description: the one line `specgate_describe` lists. */
function summaryOf(description: string): string {
  const line = description.split("\n")[0].trim();
  const m = /^(.+?[.!?])(\s|$)/.exec(line);
  return m ? m[1] : line;
}

/** The server's own tools, which open every other one. */
export const META_TOOLS: readonly string[] = ["specgate_describe", "specgate_call"];
const META = new Set(META_TOOLS);

function unknownTool(name: string): Error {
  return new Error(
    `No tool is called ${name}. Call specgate_describe with no argument for every tool there is.`
  );
}

class DescribeTool implements ITool {
  public readonly name = "specgate_describe";
  public readonly description =
    "Every tool: no argument lists them, one line each; `name` gives one tool's description and arguments. Run any with specgate_call.";
  public readonly inputSchema = {
    type: "object",
    properties: { name: { type: "string", description: "A tool's name." } },
  };

  public handler(args: Record<string, unknown>): unknown {
    const name = str(args.name);
    const all = everyTool();
    if (!name) {
      return {
        tools: Object.entries(all).map(([n, t]) => ({
          name: n,
          summary: summaryOf(t.description),
          listed: LISTED.includes(n),
        })),
        call: "specgate_call with { name, arguments }, or the tool's own name",
      };
    }
    const tool = all[name];
    if (!tool) throw unknownTool(name);
    return {
      name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      command: tool.specgate || null,
      listed: LISTED.includes(name),
    };
  }
}

class CallTool implements ITool {
  public readonly name = "specgate_call";
  public readonly description =
    "Run any tool by name with its arguments, under the same rules as calling it directly. specgate_describe lists them.";
  public readonly inputSchema = {
    type: "object",
    properties: {
      name: { type: "string", description: "The tool to run." },
      arguments: { type: "object", description: "Its arguments, as its schema declares." },
    },
    required: ["name"],
  };

  public handler(args: Record<string, unknown>): unknown {
    const name = str(args.name);
    if (!name) throw new Error("name is required: the tool to run (specgate_describe lists them).");
    if (META.has(name))
      throw new Error(`specgate_call runs a tool, not ${name}: call it directly.`);
    const tool = TOOLS[name];
    if (!tool) throw unknownTool(name);
    const inner = args.arguments;
    const toolArgs =
      inner && typeof inner === "object" && !Array.isArray(inner)
        ? (inner as Record<string, unknown>)
        : {};
    // The target's own handler: every guard it has (C10-04's contract-edit
    // refusal, the declared-arguments filter, guard_needs_person) applies.
    return tool.handler(toolArgs);
  }
}

const describeTool = new DescribeTool();
const callTool = new CallTool();

/** Every tool the server answers to: the generated ones, then the meta tools. */
export function everyTool(): Record<string, ITool> {
  return { ...TOOLS, specgate_describe: describeTool, specgate_call: callTool };
}

/** The tools `tools/list` answers, per REQ-865. */
export function listedTools(env: NodeJS.ProcessEnv = process.env): Array<{
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}> {
  const all = everyTool();
  const names = env.SPECGATE_MCP_TOOLS === "all" ? Object.keys(all) : [...LISTED];
  return names
    .filter((n) => all[n])
    .map((n) => ({ name: n, description: all[n].description, inputSchema: all[n].inputSchema }));
}

/**
 * The tool a `tools/call` runs, and the name to record for it: a
 * `specgate_call` is recorded as the tool it runs, so the compatibility exam
 * counts what ran.
 */
export function routeCall(name: unknown, args: Record<string, unknown>): CallRoute {
  const asked = String(name);
  const tool = everyTool()[asked];
  if (asked === "specgate_call") {
    const target = str(args.name);
    if (target && !META.has(target)) {
      return { tool, name: target, via: "specgate_call", known: Boolean(TOOLS[target]) };
    }
  }
  return { tool, name: asked, known: Boolean(tool) };
}

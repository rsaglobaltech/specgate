#!/usr/bin/env node
"use strict";

/**
 * MCP server for Specgate projects.
 *
 * Implements the Model Context Protocol over stdio (JSON-RPC 2.0).
 * Supported methods: initialize, tools/list, tools/call.
 *
 * This is a minimal hand-rolled implementation — no @modelcontextprotocol/sdk
 * dependency — to keep the install footprint small. It implements the subset
 * required by Claude Desktop, Cursor, Aider, and other MCP-aware clients.
 */

import { listedTools, routeCall } from "./catalog";
import * as fs from "node:fs";
import * as path from "node:path";

const PROTOCOL_VERSION = "2024-11-05";

export interface IServer {
  start(): void;
  stop(): void;
}

export interface JsonRpcMessage {
  jsonrpc: string;
  id?: number | string | null;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

/** The params of a `tools/call` request. */
interface ToolsCallParams {
  name?: string;
  arguments?: Record<string, unknown>;
}

/** The fields of a package.json this server reads. */
interface PackageManifest {
  name?: unknown;
  version: string;
}

/**
 * This file is compiled into two layouts: the repository's root `dist/` for the
 * test suite, and the package's own `dist/` for publishing. A fixed relative
 * path to package.json resolves in one and not the other, so walk up for it.
 */
function packageVersion(): string {
  let dir = __dirname;
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(dir, "package.json");
    if (fs.existsSync(candidate)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(candidate, "utf8")) as PackageManifest;
        // This package's own manifest, whatever it is called. Matching on an
        // exact name is what made this announce 0.0.0 twice: once when a path
        // assumption broke, and again when the CLI package became
        // `@rsaglobaltech/specgate` and a hard-coded `"specgate"` stopped matching.
        // The shape of the tree is the stable signal, not the spelling.
        const sibling = path.join(dir, "packages", "mcp-spec-driven", "package.json");
        if (fs.existsSync(sibling)) {
          // Reached the repository root: the manifest is beside it, not above
          // the compiled file, because the root build flattens into dist/.
          return (JSON.parse(fs.readFileSync(sibling, "utf8")) as PackageManifest).version;
        }
        // Shipped inside the CLI package and started by `specgate mcp serve`:
        // the server is that package's version.
        if (
          typeof pkg.name === "string" &&
          (pkg.name.endsWith("/mcp-server") || pkg.name === "@rsaglobaltech/specgate")
        ) {
          return pkg.version;
        }
      } catch {
        // Keep walking — a malformed manifest above us is not ours.
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return "0.0.0";
}

const SERVER_INFO = {
  name: "mcp-spec-driven",
  version: packageVersion(),
};

// ── JSON-RPC framing over stdio ──────────────────────────────────────────────────

export class McpServer implements IServer {
  private buffer: string = "";
  /**
   * How the client frames its messages, and so how it is answered. MCP's stdio
   * transport is one JSON document a line; Content-Length headers are the
   * language servers' way, and a client of MCP reads them as a broken server —
   * Claude Code reported this one "failed" (found by the compatibility exam,
   * 2026-11-24). A client that does send headers is still answered with them.
   */
  private framing: "line" | "header" = "line";

  public start(): void {
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk: Buffer | string) => {
      const messages = this.readMessage(chunk);
      for (const msg of messages) {
        this.handleMessage(msg);
      }
    });
    process.stdin.on("end", () => {
      this.stop();
    });

    // Log activation to stderr so clients see it (stdout is reserved for JSON-RPC)
    process.stderr.write(`mcp-spec-driven ${SERVER_INFO.version} ready\n`);
  }

  public stop(): void {
    process.exit(0);
  }

  public readMessage(chunk: Buffer | string): JsonRpcMessage[] {
    this.buffer += chunk.toString();

    const messages: JsonRpcMessage[] = [];
    // Try Content-Length framing first (per LSP/MCP convention)
    while (true) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) break;
      const headers = this.buffer.slice(0, headerEnd);
      const lengthMatch = headers.match(/Content-Length:\s*(\d+)/i);
      if (!lengthMatch) {
        // Bad header — drop until next \r\n\r\n
        this.buffer = this.buffer.slice(headerEnd + 4);
        continue;
      }
      const length = parseInt(lengthMatch[1], 10);
      const messageStart = headerEnd + 4;
      if (this.buffer.length < messageStart + length) break;
      const body = this.buffer.slice(messageStart, messageStart + length);
      this.buffer = this.buffer.slice(messageStart + length);
      this.framing = "header";
      try {
        messages.push(JSON.parse(body));
      } catch (err: unknown) {
        const error = err as Error;
        this.writeError(null, -32700, `Parse error: ${error.message}`);
      }
    }

    // Also try newline-delimited JSON (used by some clients)
    if (messages.length === 0 && this.buffer.includes("\n")) {
      const lines = this.buffer.split("\n");
      this.buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          messages.push(JSON.parse(trimmed));
        } catch {
          // not JSON — ignore (probably a Content-Length header fragment)
        }
      }
    }

    return messages;
  }

  public writeMessage(message: JsonRpcMessage): void {
    const body = JSON.stringify(message);
    process.stdout.write(
      this.framing === "header"
        ? `Content-Length: ${Buffer.byteLength(body, "utf8")}\r\n\r\n${body}`
        : `${body}\n`
    );
  }

  private writeError(
    id: string | number | null,
    code: number,
    message: string,
    data?: unknown
  ): void {
    this.writeMessage({
      jsonrpc: "2.0",
      id,
      error: { code, message, ...(data !== undefined ? { data } : {}) },
    });
  }

  private writeResult(id: string | number | null, result: unknown): void {
    this.writeMessage({ jsonrpc: "2.0", id, result });
  }

  // ── Method dispatch ──────────────────────────────────────────────────────────────────────

  public handleMessage(msg: JsonRpcMessage): void {
    if (msg.jsonrpc !== "2.0") {
      this.writeError(msg.id || null, -32600, "Invalid request: missing jsonrpc=2.0");
      return;
    }

    const { id = null, method, params } = msg;

    try {
      switch (method) {
        case "initialize":
          this.writeResult(id, {
            protocolVersion: PROTOCOL_VERSION,
            serverInfo: SERVER_INFO,
            capabilities: { tools: {} },
          });
          break;

        case "initialized":
        case "notifications/initialized":
          // Notification — no response
          break;

        case "tools/list":
          // lean-mcp-help REQ-865: a few tools and the two that open the rest;
          // every tool stays callable by its name. SPECGATE_MCP_TOOLS=all lists them all.
          this.writeResult(id, { tools: listedTools(process.env) });
          break;

        case "tools/call": {
          const call = params as ToolsCallParams | null | undefined;
          const toolName = call && call.name;
          const args = (call && call.arguments) || {};
          const route = routeCall(toolName, args);
          const tool = route.tool;
          // compat-evidence REQ-717: what this server was asked, for whoever measures its use;
          // a specgate_call is recorded as the tool it ran (lean-mcp-help REQ-867).
          if (process.env.SPECGATE_MCP_LOG) {
            try {
              const ran = route.via ? { tool: route.name, via: route.via } : { tool: route.name };
              fs.appendFileSync(
                process.env.SPECGATE_MCP_LOG,
                `${JSON.stringify({ t: Date.now() / 1000, ...ran, known: route.known })}\n`,
                "utf8"
              );
            } catch {
              /* a log that cannot be written never fails a call */
            }
          }
          if (!tool) {
            this.writeError(id, -32601, `Unknown tool: ${toolName}`);
            break;
          }
          try {
            const result = tool.handler(args);
            this.writeResult(id, {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(result, null, 2),
                },
              ],
              isError: false,
            });
          } catch (err: unknown) {
            const error = err as Error;
            this.writeResult(id, {
              content: [{ type: "text", text: `Error: ${error.message}` }],
              isError: true,
            });
          }
          break;
        }

        case "ping":
          this.writeResult(id, {});
          break;

        case "shutdown":
          this.writeResult(id, null);
          this.stop();
          break;

        default:
          if (id !== undefined && id !== null) {
            this.writeError(id, -32601, `Method not found: ${method}`);
          }
        // else: notification — ignore unknown notifications
      }
    } catch (err: unknown) {
      const error = err as Error;
      this.writeError(id, -32603, `Internal error: ${error.message}`);
    }
  }
}

if (require.main === module) {
  const server = new McpServer();
  server.start();
}

// Export a default instance for tests to bind to
export const defaultServer = new McpServer();
export const handleMessage = (msg: JsonRpcMessage) => defaultServer.handleMessage(msg);
export const readMessage = (chunk: Buffer | string) => defaultServer.readMessage(chunk);
export const writeMessage = (msg: JsonRpcMessage) => defaultServer.writeMessage(msg);

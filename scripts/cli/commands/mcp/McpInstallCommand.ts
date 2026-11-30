import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { BaseCommand } from "../../../lib/command";
import { spawnSync } from "node:child_process";
import { agentIo, AgentIo } from "../../../lib/agent";
import { codexConfigFile, CODEX_UNATTENDED, withServerKeys } from "../../../lib/codex-config";

export class McpInstallCommand extends BaseCommand {
  public execute(): void {
    if (this.args.includes("--help") || this.args.includes("-h")) {
      process.stdout.write(
        "\n  specgate mcp install --client <claude|claude-code|cursor|opencode|codex|jetbrains> [--json]\n\n" +
          "  Writes the MCP server configuration for one AI client, so the agent can\n" +
          "  read the spec tree and run the gate as tools. opencode: the project's\n" +
          "  opencode.json; codex: `codex mcp add`, your own Codex configuration;\n" +
          "  jetbrains: ~/.jetbrains/mcp/mcp.json, which JetBrains Air reads, and the\n" +
          "  entry to paste into the AI Assistant's MCP settings; claude-code: the\n" +
          "  project's .mcp.json (claude is Claude Desktop).\n\n"
      );
      process.exit(0);
    }
    const isJson = this.args.includes("--json");
    const io: AgentIo = agentIo(isJson);
    const clientIdx = this.args.indexOf("--client");

    if (clientIdx === -1 || !this.args[clientIdx + 1]) {
      io.fail({ installed: false }, [
        {
          code: "missing_client",
          message:
            "Missing required flag: --client <claude|claude-code|cursor|opencode|codex|jetbrains>",
          severity: "error",
          fix: "Pass --client <client>",
        },
      ]);
      process.exitCode = 2;
      return;
    }
    const client = this.args[clientIdx + 1];

    let configPath = "";
    // The client's own file: keep every key it has, add ours under mcpServers.
    let configObj: { mcpServers?: Record<string, unknown>; [key: string]: unknown } = {};
    const mcpConfig = {
      command: "npx",
      args: ["-y", "@rsaglobaltech/specgate@latest", "mcp", "serve"],
    };

    // harness-compat REQ-713: OpenCode reads the project's opencode.json.
    if (client === "opencode") {
      const file = path.join(process.cwd(), "opencode.json");
      let doc: { mcp?: Record<string, unknown>; [key: string]: unknown } = {};
      if (fs.existsSync(file)) {
        try {
          doc = JSON.parse(fs.readFileSync(file, "utf8"));
        } catch {
          io.fail({ installed: false }, [
            {
              code: "invalid_config",
              message: `Could not parse ${file}`,
              severity: "error",
              fix: "Fix the JSON file",
            },
          ]);
          process.exitCode = 1;
          return;
        }
      }
      doc.mcp = {
        ...(doc.mcp || {}),
        specgate: { type: "local", command: [mcpConfig.command, ...mcpConfig.args], enabled: true },
      };
      fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
      io.emit({ installed: true, client, configPath: file }, () => {
        console.log(`✅ MCP server configured for opencode in ${file}`);
      });
      return;
    }
    // REQ-713: Codex reads no project MCP configuration (measured with 0.154),
    // so it goes into the Developer's own, through Codex itself — and says so.
    if (client === "codex") {
      const r = spawnSync(
        process.env.SPECGATE_CODEX || "codex",
        ["mcp", "add", "specgate", "--", mcpConfig.command, ...mcpConfig.args],
        { encoding: "utf8" }
      );
      if (r.status !== 0) {
        io.fail({ installed: false }, [
          {
            code: "codex_mcp_add_failed",
            message: `codex mcp add failed: ${(r.stderr || r.stdout || String(r.error || "")).trim()}`,
            severity: "error",
            fix: "Install Codex (codex --version), then run this again",
          },
        ]);
        process.exitCode = 1;
        return;
      }
      // jetbrains-agents REQ-828: `codex mcp add` has no option for a tool's approval or a
      // server's start-up time, so they are written into the section it just wrote.
      const toml = codexConfigFile();
      let unattended = false;
      try {
        const r = withServerKeys(fs.readFileSync(toml, "utf8"), "specgate", CODEX_UNATTENDED);
        if (r.found) {
          fs.writeFileSync(toml, r.toml);
          unattended = true;
        }
      } catch {
        unattended = false;
      }
      const keys = CODEX_UNATTENDED.map(([k, v]) => `${k} = ${v}`).join(", ");
      io.emit(
        {
          installed: true,
          client,
          configPath: "codex mcp (global)",
          global: true,
          unattended,
          ...(unattended ? { codexConfig: toml } : {}),
        },
        () => {
          console.log("✅ MCP server added to Codex with `codex mcp add specgate`");
          console.log(
            "   This is your own Codex configuration: it applies to every project, not only this one."
          );
          if (unattended) {
            console.log(
              `   So that \`codex exec\` calls its tools with nobody to approve them: ${keys}`
            );
            console.log(`   under [mcp_servers.specgate] in ${toml}`);
          } else {
            console.log(
              `   ${toml} has no [mcp_servers.specgate] section: \`codex exec\` needs ${keys} there to call its tools.`
            );
          }
        }
      );
      return;
    }
    // jetbrains-agents REQ-827: Claude Code reads the project's .mcp.json (project
    // scope); `claude` stays Claude Desktop, a different application.
    if (client === "claude-code") {
      const file = path.join(process.cwd(), ".mcp.json");
      let doc: { mcpServers?: Record<string, unknown>; [key: string]: unknown } = {};
      if (fs.existsSync(file)) {
        try {
          doc = JSON.parse(fs.readFileSync(file, "utf8"));
        } catch {
          io.fail({ installed: false }, [
            {
              code: "invalid_config",
              message: `Could not parse ${file}`,
              severity: "error",
              fix: "Fix the JSON file",
            },
          ]);
          process.exitCode = 1;
          return;
        }
      }
      doc.mcpServers = { ...(doc.mcpServers || {}), specgate: mcpConfig };
      fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
      io.emit({ installed: true, client, configPath: file }, () => {
        console.log(`✅ MCP server configured for Claude Code in ${file}`);
        console.log("   Claude Code asks once whether to trust this project's servers: say yes.");
      });
      return;
    }
    // jetbrains-agents REQ-826: JetBrains Air reads ~/.jetbrains/mcp/mcp.json, in the
    // common mcpServers format, on every platform; the AI Assistant keeps its servers
    // as an IDE setting, with no file, so its entry is printed to paste there.
    if (client === "jetbrains") {
      const file = path.join(os.homedir(), ".jetbrains", "mcp", "mcp.json");
      let doc: { mcpServers?: Record<string, unknown>; [key: string]: unknown } = {};
      if (fs.existsSync(file)) {
        try {
          doc = JSON.parse(fs.readFileSync(file, "utf8"));
        } catch {
          io.fail({ installed: false }, [
            {
              code: "invalid_config",
              message: `Could not parse ${file}`,
              severity: "error",
              fix: "Fix the JSON file",
            },
          ]);
          process.exitCode = 1;
          return;
        }
      }
      doc.mcpServers = { ...(doc.mcpServers || {}), specgate: mcpConfig };
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
      const aiAssistant = { mcpServers: { specgate: mcpConfig } };
      io.emit({ installed: true, client, configPath: file, global: true, aiAssistant }, () => {
        console.log(`✅ MCP server added for JetBrains Air in ${file}`);
        console.log(
          "   This is your own JetBrains configuration: every project shares it, from the next agent session."
        );
        console.log(
          "   For the AI Assistant's chat, which keeps its servers as an IDE setting, paste this into"
        );
        console.log("   Settings | Tools | AI Assistant | Model Context Protocol (MCP) → Add:");
        console.log(
          JSON.stringify(aiAssistant, null, 2)
            .split("\n")
            .map((l) => `   ${l}`)
            .join("\n")
        );
      });
      return;
    }
    if (client === "claude") {
      configPath = path.join(
        os.homedir(),
        process.platform === "win32"
          ? "AppData/Roaming/Claude/claude_desktop_config.json"
          : "Library/Application Support/Claude/claude_desktop_config.json"
      );
    } else if (client === "cursor") {
      configPath = path.join(os.homedir(), ".cursor/mcp.json");
    } else {
      io.fail({ installed: false }, [
        {
          code: "unsupported_client",
          message: `Client '${client}' is not supported yet.`,
          severity: "error",
          fix: "Use claude, claude-code, cursor, opencode, codex or jetbrains",
        },
      ]);
      process.exitCode = 2;
      return;
    }

    if (fs.existsSync(configPath)) {
      try {
        configObj = JSON.parse(fs.readFileSync(configPath, "utf8"));
      } catch {
        io.fail({ installed: false }, [
          {
            code: "invalid_config",
            message: `Could not parse existing config at ${configPath}`,
            severity: "error",
            fix: "Fix the JSON file",
          },
        ]);
        process.exitCode = 1;
        return;
      }
    }

    if (!configObj.mcpServers) configObj.mcpServers = {};
    configObj.mcpServers["spec-driven"] = mcpConfig;

    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(configObj, null, 2));

    io.emit({ installed: true, client, configPath }, () => {
      console.log(`✅ MCP server configured for ${client} at ${configPath}`);
    });
  }
}

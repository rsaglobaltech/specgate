/**
 * agent-runs-gate REQ-862: this specgate, called by its own path.
 *
 * An agent told to run `specgate` ran whatever was on its PATH — an old global
 * install, or none — so the harness used to forbid it. Called through the node
 * running the harness and the package's own `bin/specgate.js`, it is this
 * version, wherever the agent runs on this machine.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { quoteArg } from "./escape";

/** The package's `bin/specgate.js`, found upward from this file (src or dist). */
export function ownBin(): string {
  let dir = __dirname;
  for (;;) {
    const bin = path.join(dir, "bin", "specgate.js");
    if (fs.existsSync(bin) && fs.existsSync(path.join(dir, "package.json"))) return bin;
    const up = path.dirname(dir);
    if (up === dir) return path.resolve(__dirname, "..", "..", "..", "bin", "specgate.js");
    dir = up;
  }
}

/** Where `name` resolves on the PATH, its links followed; "" when it does not. */
function onPath(name: string): string {
  if (process.platform === "win32") return "";
  for (const dir of String(process.env.PATH || "").split(path.delimiter)) {
    if (!dir) continue;
    const file = path.join(dir, name);
    try {
      if (fs.statSync(file).isFile()) return fs.realpathSync(file);
    } catch {
      // not in this one
    }
  }
  return "";
}

function real(file: string): string {
  try {
    return fs.realpathSync(file);
  } catch {
    return file;
  }
}

/**
 * This specgate as an agent types it: `specgate` when the PATH's is this one,
 * otherwise `node <bin>` — bare `node` when the PATH's is the one running
 * here. The shortest form that is still this version is the one a person's
 * own permission list (`Bash(specgate *)`, `Bash(node *)`) already allows:
 * measured on 2026-12-10, `/usr/local/bin/node …` was refused by such a list
 * on every Claude run, and `ask` with it.
 */
export function ownSpecgate(): string {
  const bin = ownBin();
  if (onPath("specgate") === real(bin)) return "specgate";
  const node = onPath("node") === real(process.execPath) ? "node" : quoteArg(process.execPath);
  return `${node} ${quoteArg(bin)}`;
}

/** The command an agent checks its requirement with: `<node> <bin> harness gate`. */
export function ownGatePrefix(): string {
  return `${ownSpecgate()} harness gate`;
}

export function ownGateCommand(requirement: string): string {
  return `${ownGatePrefix()} ${requirement}`;
}

/**
 * What the prompt names, or nothing in a sandbox: a container does not hold
 * this node or this package at their paths on the machine.
 */
export function ownCommands(
  requirement: string,
  sandboxed: boolean
): { specgate: string; gate: string } | undefined {
  if (sandboxed) return undefined;
  return { specgate: ownSpecgate(), gate: ownGateCommand(requirement) };
}

/**
 * Where the project's own commands run (harness-trust REQ-975, REQ-976).
 *
 * `sandbox:` isolated the agent; the tests it wrote then ran on the person's
 * machine, with their files and their network. With `sandbox: { runs: all }`
 * every command taken from the project runs in the same place as the agent —
 * setup, architecture, tests, scenarios, principles and quality checks — while
 * specgate, git and the verdict stay on the host, which reads the exit code
 * and the reports the command left in the worktree.
 *
 * A place never falls back to the host: when the sandbox is gone, `missing()`
 * says so and the caller runs nothing.
 */

import { spawnSync } from "node:child_process";
import { sandboxCommand, type SandboxConfig } from "../../packages/core/src/domain/Sandbox";
import { sandboxAround } from "./sandbox-registry";
import { sbxExecLine, sbxList, shq } from "./sbx";

export interface LineOptions {
  /** Names of the host's variables the command gets; no other reaches it. */
  env?: readonly string[];
  /** Host folders it sees besides the worktree (a container's). */
  mounts?: readonly string[];
  /** The caller's deadline: the command ends itself soon after, inside too. */
  timeoutMs?: number;
}

export interface CommandPlace {
  /** The host command line that runs `command` in the sandbox, from the worktree. */
  line(command: string, opts?: LineOptions): string;
  /** Why the sandbox cannot run anything now, or null when it can. */
  missing(): string | null;
}

/** Added to the caller's deadline, so the host ends the command first and says so. */
const GRACE_S = 10;

/**
 * The command as the sandbox's shell gets it. Ending the client on the host
 * does not end what runs inside, so the command carries its own deadline.
 */
export function endsItself(command: string, timeoutMs?: number): string {
  if (!timeoutMs) return command;
  const seconds = Math.ceil(timeoutMs / 1000) + GRACE_S;
  return (
    `if command -v timeout >/dev/null 2>&1; then exec timeout -k 5 ${seconds} sh -c ${shq(command)}; ` +
    `else exec sh -c ${shq(command)}; fi`
  );
}

/** A container runs as the person's uid, often with no home there: package managers need one. */
const WITH_HOME = '[ -w "$HOME" ] || export HOME=/tmp; ';

function inContainer(dir: string, config: SandboxConfig): CommandPlace {
  const ask = (args: string[], timeout: number) =>
    spawnSync(config.engine, args, { encoding: "utf8", timeout });
  return {
    line: (command, opts = {}) =>
      sandboxCommand(WITH_HOME + endsItself(command, opts.timeoutMs), config, {
        worktree: dir,
        mounts: [...(opts.mounts || [])],
        env: [...(opts.env || [])],
        user:
          typeof process.getuid === "function" && typeof process.getgid === "function"
            ? `${process.getuid()}:${process.getgid()}`
            : null,
      }),
    missing: () => {
      if (ask(["image", "inspect", config.image], 30_000).status === 0) return null;
      if (ask(["version"], 30_000).status !== 0)
        return `${config.engine} does not answer, so the sandbox's commands cannot run`;
      const pull = ask(["pull", config.image], 10 * 60_000);
      if (pull.status === 0) return null;
      const why = `${pull.stderr || ""}`.trim().split("\n").pop() || "the pull failed";
      return `the sandbox image ${config.image} is not here and could not be pulled: ${why}`;
    },
  };
}

function inSbx(dir: string): CommandPlace {
  const box = sandboxAround(dir);
  const none = `no sandbox holds ${dir}: only a worktree of \`specgate harness run\` is in one`;
  return {
    line: (command, opts = {}) => {
      // Never reached after `missing()`; a command with no place must not become a host command.
      if (!box) throw new Error(none);
      return sbxExecLine(box.name, dir, endsItself(command, opts.timeoutMs), [...(opts.env || [])]);
    },
    missing: () => {
      if (!box) return none;
      const alive = sbxList();
      if (alive === null) return "sbx does not answer, so the sandbox's commands cannot run";
      return alive.includes(box.name) ? null : `the sandbox ${box.name} is gone`;
    },
  };
}

/** The place of the project's commands for `dir`, or null: this machine, as without the setting. */
export function commandPlace(
  dir: string,
  sandbox: SandboxConfig | null | undefined
): CommandPlace | null {
  if (!sandbox || sandbox.runs !== "all") return null;
  return sandbox.engine === "sbx" ? inSbx(dir) : inContainer(dir, sandbox);
}

/** `command` as the host runs it: in `place` when there is one. */
export function placed(command: string, place?: CommandPlace | null, opts?: LineOptions): string {
  return place ? place.line(command, opts) : command;
}

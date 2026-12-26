import { error, warning, type Diagnostic } from "./diagnostics";
import { branchControls } from "./controls";

const FIX = {
  contract_changed_on_branch:
    "Put its text back as it is on the base; or open a change that modifies it — specgate propose <change-id> — and have a person approve it.",
  controls_changed_on_branch:
    "Put it back as it is on the base; or name the file in the design of a change — specgate propose <change-id> — and have a person approve it. Make .specgate/ and docs/specs/changes/*/approvals.json code-owned, so that a change to them needs a review.",
};

/** reviewed-controls REQ-754, REQ-983: what the branch changed, as the gate reports it. */
export function branchFindings(
  projectDir: string,
  base: string,
  testCmd: string
): { errors: Diagnostic[]; warnings: Diagnostic[] } {
  const found = branchControls(projectDir, base, testCmd);
  const out = { errors: [] as Diagnostic[], warnings: [] as Diagnostic[] };
  if (found.state !== "checked") return out;
  for (const c of found.changed) {
    const message =
      c.code === "contract_changed_on_branch"
        ? `${c.what} — on this branch, against ${base}: it was delivered, and no approved change of the branch says so.`
        : `${c.what} on this branch, against ${base}: ${c.by ? `the approved change ${c.by} names ${c.target}` : "a person who reviews the branch reads it before it merges"}.`;
    const extra = { target: c.target, fix: FIX[c.code] };
    if (c.severity === "error") out.errors.push(error(c.code, message, extra));
    else out.warnings.push(warning(c.code, message, extra));
  }
  return out;
}

/**
 * What a proposal says its request leaves open (REQ-1005, REQ-1006): the
 * `## Open points` of discover.md.
 *
 * An agent told that an open decision is a question decided it in silence, and
 * filled in every section it was given. So the decision has a section, and
 * whoever approves the change is shown it.
 */

import { withoutHtmlComments } from "./HtmlComments";

const HEADING = /^##\s+(open points|puntos abiertos|offene punkte)\s*$/i;

export interface OpenPoints {
  /** The section is there, whatever it holds. */
  present: boolean;
  /** Questions for the person; `answer` is empty while there is none. */
  questions: { text: string; answer: string }[];
  /** What the author decided. */
  assumed: string[];
  /** Why nothing is open, or empty. */
  none: string;
  /** Other lines of the section: shown, and no answer to it. */
  other: string[];
}

/** The items of a list, each with the lines it was wrapped on. */
function items(lines: readonly string[]): string[] {
  const out: string[] = [];
  let open = false;
  for (const line of lines) {
    const text = line.trim();
    if (!text) open = false;
    else if (/^[-*]\s/.test(text)) {
      out.push(text.slice(2).trim());
      open = true;
    } else if (open) out[out.length - 1] += ` ${text}`;
    else {
      out.push(text);
      open = true;
    }
  }
  return out;
}

export function openPointsOf(discover: string): OpenPoints {
  const found: OpenPoints = { present: false, questions: [], assumed: [], none: "", other: [] };
  const lines = withoutHtmlComments(discover).split(/\r?\n/);
  const start = lines.findIndex((l) => HEADING.test(l.trim()));
  if (start < 0) return found;
  found.present = true;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^#{1,2}\s/.test(l));
  for (const item of items(end < 0 ? rest : rest.slice(0, end))) {
    // `**Q:**` and `Q1:` are the same line as `Q:`.
    const plain = item.replaceAll("**", "");
    const cut = plain.indexOf(":");
    const label = plain.slice(0, Math.max(cut, 0)).trim().toLowerCase();
    const text = plain.slice(cut + 1).trim();
    if (/^q ?\d*$/.test(label) && text) {
      const arrow = /→|->/.exec(text);
      found.questions.push(
        arrow
          ? {
              text: text.slice(0, arrow.index).trim(),
              answer: text.slice(arrow.index + arrow[0].length).trim(),
            }
          : { text, answer: "" }
      );
    } else if (label === "assumed" && text) found.assumed.push(text);
    else if (label === "none" && text) found.none = text;
    else found.other.push(item);
  }
  return found;
}

/** The section says something: a question, an assumption, or why there is neither. */
export const openPointsWritten = (p: OpenPoints): boolean =>
  p.questions.length > 0 || p.assumed.length > 0 || p.none !== "";

export const OPEN_POINTS_FIX =
  "Under `## Open points` in discover.md write what the request does not say, one line each: " +
  "`- Q: <question>` for the person, `- Assumed: <what you decided>`, or `- None: <why>`.";

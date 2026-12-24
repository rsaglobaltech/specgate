/**
 * Text between two marks, read in one pass. A pattern such as
 * `/<!--[\s\S]*?-->/g` starts over at each mark that is never closed, and a
 * file full of them takes minutes: a branch must not be able to do that to the
 * gate that reads it.
 */
export function replaceBetween(
  text: string,
  open: string,
  close: string,
  by: (found: string) => string = () => ""
): string {
  let out = "";
  let at = 0;
  for (;;) {
    const from = text.indexOf(open, at);
    const to = from < 0 ? -1 : text.indexOf(close, from + open.length);
    // Never closed: nothing after it is, either.
    if (to < 0) return out + text.slice(at);
    out += text.slice(at, from) + by(text.slice(from, to + close.length));
    at = to + close.length;
  }
}

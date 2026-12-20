/**
 * The two sections every brief needs since 1.11 (REQ-910), for the tests that
 * are about something else. Added at the end, so line numbers stay.
 */
export const WHY = "\n## Why\n\nA student finds today's lesson in under 10 seconds.\n";
export const QUALITY = "\n## Quality\n\n- reliability: Available 99.5% of each month.\n";

/** `text` with whichever of the two it lacks; notes with no module section as they are. */
export function withRequiredTier(text: string): string {
  if (!/^## Module:/m.test(text)) return text;
  return (
    text +
    (/^## (Why|Por qué|Goals|Objectives|Objetivos)$/m.test(text) ? "" : WHY) +
    (/^## (Quality|Calidad)/m.test(text) ? "" : QUALITY)
  );
}

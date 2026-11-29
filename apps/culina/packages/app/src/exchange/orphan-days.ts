// "The date, no more": a day of cooking without a live own dish is a remnant of a deleted dish and is
// dropped, from the export, from a replace and from a merge (docs/data-model.md, Date a dish was
// cooked). Pure: the records come in.
import type { ExportRecord } from '@culina/engine';

/** The family ids of dish records (`version.family`). */
export const dishFamilies = (dishes: readonly ExportRecord[]): Set<string> =>
  new Set(
    dishes.flatMap((d) => {
      const family = (d.version as { family?: unknown } | undefined)?.family;
      return typeof family === 'string' ? [family] : [];
    }),
  );

/**
 * The day records (and the verdicts, which follow the same rule) of a shipped dish, or of an own
 * dish whose family is among `families`. Which dishes a later build ships is not known when a file
 * is read, so those of shipped dishes stay.
 */
export const daysOfLiveDishes = (
  cooked: readonly ExportRecord[],
  families: ReadonlySet<string>,
): ExportRecord[] =>
  cooked.filter(
    (c) => c.origin === 'shipped' || (typeof c.dish === 'string' && families.has(c.dish)),
  );

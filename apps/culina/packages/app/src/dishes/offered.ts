// Which dishes may be offered as an idea outside the walk of Today ("What it can become", the dishes
// of the next skill): never one marked "Not for me" (a shipped dish and its own copy are one dish,
// as in the walk), and with "Without meat and fish" on only one known to be without. Pure.
import type { Verdict } from '@culina/engine';
import type { DishEntry } from '../browse/entry';
import type { DishFilter } from '../browse/filter';
import { dishOf } from './ideas';

/**
 * @param entries - Every dish as the lists show them.
 * @param verdicts - The verdict of an entry, by entry key.
 * @param filter - The dish filter; only "Without meat and fish" is read.
 */
export const offeredTest = (
  entries: readonly DishEntry[],
  verdicts: ReadonlyMap<string, Verdict>,
  filter: DishFilter,
): ((entry: DishEntry) => boolean) => {
  const refused = new Set(
    entries.filter((e) => verdicts.get(e.key) === 'not-for-me').map((e) => dishOf(e)),
  );
  return (entry) =>
    !refused.has(dishOf(entry)) && (filter.meatFree !== true || entry.meatFree === true);
};

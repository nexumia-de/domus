// The test of `offered.ts` as the notebook and the dish filter have it now.
import { dishEntries } from '../browse/entries';
import type { DishEntry } from '../browse/entry';
import { currentDishFilter, type DishFilter } from '../browse/filter';
import { verdictOf } from '../notebook';
import { offeredTest } from './offered';

/** @param filter - The dish filter to judge by; default the one chosen now. */
export const offeredNow = (
  filter: DishFilter = currentDishFilter(),
): ((entry: DishEntry) => boolean) => {
  const entries = dishEntries();
  const verdicts = new Map(
    entries.flatMap((e) => {
      const v = verdictOf(e.origin, e.id);
      return v === undefined ? [] : [[e.key, v.verdict] as const];
    }),
  );
  return offeredTest(entries, verdicts, filter);
};

// The test of `offered.ts` as the notebook and the dish filter have it now.
import { dishEntries } from '../browse/entries';
import type { DishEntry } from '../browse/entry';
import { currentDishFilter } from '../browse/filter';
import { verdictOf } from '../notebook';
import { offeredTest } from './offered';

export const offeredNow = (): ((entry: DishEntry) => boolean) => {
  const entries = dishEntries();
  const verdicts = new Map(
    entries.flatMap((e) => {
      const v = verdictOf(e.origin, e.id);
      return v === undefined ? [] : [[e.key, v.verdict] as const];
    }),
  );
  return offeredTest(entries, verdicts, currentDishFilter());
};

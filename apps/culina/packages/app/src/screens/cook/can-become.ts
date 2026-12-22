// "What it can become" over the notebook and the shipped dishes (src/dishes/pan-dishes.ts). The
// staples are the ingredients marked as always there; before any is set up (none there, none
// gone), the preselection of "Your staples", which a cook starting out unticks from, so a pan is
// not judged against an empty kitchen. A dish marked "Not for me" is left out, and with "Without
// meat and fish" every dish not known to be without (src/dishes/offered.ts).
import { dishEntries } from '../../browse/entries';
import { currentDishFilter } from '../../browse/filter';
import { shippedNow } from '../../cook/entries';
import { cookToday, notebookSource } from '../../cook/source';
import { finished, panDishesSteps, type PanDish } from '../../dishes/pan-dishes';
import { offeredNow } from '../../dishes/offered-now';
import { framesNow, staplesOnly, staplesSetUp } from '../../dishes/without-shopping';
import { STAPLES, stapleIds } from '../../stock/staples';

/**
 * The dishes the pan and the staples allow, best first, worked out in steps (`panDishesSteps`).
 * Nothing is read before the first step, so a tap that asks is not held by it.
 */
export function* becomeSteps(pan: readonly string[], limit = 5): Generator<void, PanDish[]> {
  yield;
  const source = notebookSource();
  const staples = staplesSetUp() ? stapleIds(staplesOnly(source).stock) : STAPLES.map((s) => s.id);
  const notRefused = offeredNow({});
  const entries = new Map(
    dishEntries()
      .filter(notRefused)
      .map((e) => [e.key, e]),
  );
  return yield* panDishesSteps(
    {
      source,
      pan,
      staples,
      today: cookToday(),
      shipped: shippedNow(),
      frames: framesNow(),
      entries,
      meatFree: currentDishFilter().meatFree === true,
    },
    limit,
  );
}

/** The dishes the pan and the staples allow, best first, at once. */
export const becomeNow = (pan: readonly string[], limit = 5): PanDish[] =>
  finished(becomeSteps(pan, limit));

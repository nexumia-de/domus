// What "it's gone" writes to the shopping list for a staple, as one object the screen takes from the
// hand-over module (`hand-over.js`, src/screens/hand-over/chunk.ts): the list package's rules and
// usual items stay out of main.js (test/build.test.ts), so main.js reaches this only through the
// module it loads when the first staple goes. Tests import it directly.
import { OTHER_CATEGORY, usualCategory } from '@nexumia-de/list';
import { handOverGone, undoHandOver, type HandOver, type UndoOutcome } from './hand-over';
import type { ChangeResult, StockSpace } from '../shared-stock/space';

/** What the notebook needs of the list for a staple that is gone. */
export interface GoneListing {
  /** Puts the staple on the list unless an open entry names it; the entry has no amount. */
  put(
    space: StockSpace,
    staple: { name: string; ingredientId: string },
    deps: { now: () => string; newId: () => string },
  ): Promise<ChangeResult<HandOver>>;
  /** Takes the entry back as far as the list still holds what was written. */
  undo(space: StockSpace, written: HandOver['undo']): Promise<ChangeResult<UndoOutcome>>;
}

export const goneListing: GoneListing = {
  put: (space, { name, ingredientId }, deps) =>
    handOverGone(
      space,
      {
        name,
        ingredientId,
        origins: [{ kind: 'staple' }],
        catalogue: { ingredientId, categoryId: usualCategory(name) ?? OTHER_CATEGORY },
      },
      deps,
    ),
  undo: (space, written) => undoHandOver(space, written),
};

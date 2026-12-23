// "It's gone" for a staple, the two writes in one space with one Undo, for both shells (the web
// app's notebook/stock.ts, the native app's session). The staple goes on the shopping list
// (nothing is added where an open entry names it already) and then out of the stock, still a
// staple. The list is written first: an app that closes between the two writes leaves an entry the
// cook can tick off, never a staple that is out and on no list. When the stock write fails the list
// is taken back. Both writes go to one space, also when another is chosen between them.
// The list's rules come in as `listing` (../shared-list/gone.ts): the web app loads them on demand.
import type { GoneListing } from '../shared-list/gone';
import { goneEdit, restoreEdit } from './edits';
import type { ChangeResult, StockSpace } from './space';

export type MarkedGone =
  | { ok: true; undo: () => Promise<ChangeResult<unknown>> }
  | Extract<ChangeResult<never>, { ok: false }>;

export const markGoneIn = async (
  space: StockSpace,
  listing: GoneListing,
  staple: { name: string; ingredientId: string },
  deps: { now: () => string; newId: () => string },
): Promise<MarkedGone> => {
  const listed = await listing.put(space, staple, deps);
  if (!listed.ok) return listed;
  const gone = await space.change((records) => goneEdit(records, staple.ingredientId, deps.now()), {
    spaceId: listed.spaceId,
  });
  if (!gone.ok) {
    await listing.undo(space, listed.outcome.undo);
    return gone;
  }
  return {
    ok: true,
    undo: async () => {
      const back = await space.change((records) => restoreEdit(records, gone.outcome), {
        spaceId: gone.spaceId,
      });
      return back.ok ? listing.undo(space, listed.outcome.undo) : back;
    },
  };
};

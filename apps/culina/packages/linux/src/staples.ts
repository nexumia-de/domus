// "Your staples" without a screen (the web app's #/stock/staples and the staples on its Stock screen,
// apps/culina/docs/behaviour.md): which are set up and which are out, what the set-up page starts
// from (the web app's preselection on a first visit), "Save staples", "It's gone" and "It's there
// again", each with its Undo. The rules and the edits are the web app's; nothing is judged here.
// No `gi://`, so Node tests run it.
import type { Lang } from '@culina/engine';
import {
  displayName,
  goneEdit,
  goneListing,
  initialStaples,
  listedStaples,
  markGoneIn,
  outStaples,
  restoreEdit,
  restoreStaplesEdit,
  searchRows,
  stapleIds,
  staplesEdit,
  tickEdit,
  type IngredientRecord,
  type OutStaple,
  type StockRecord,
  type StockSpace,
  type StockUndo,
} from '@culina/app/core';

/** A staple that is set up: there, or out with an open entry on the shopping list or without one. */
export interface StapleNow {
  id: string;
  state: 'there' | 'gone-on-list' | 'gone';
}

/** Takes a change back in the space it was made in. @returns false when nothing could be written. */
export type TakeBack = () => Promise<boolean>;

/** A thing a search of the set-up page found, and the name it was found through, if another. */
export interface FoundFood {
  id: string;
  name: string;
  alias?: string;
}

export interface Staples {
  /** The staples of the shown space that the catalogue knows, there and out, in record order. */
  now(): StapleNow[];
  /** What the set-up page lists, what is ticked at first, and which staples are set up then. */
  start(): { offered: string[]; chosen: string[]; setUp: string[] };
  /** The catalogue's foods with a name that matches, the food itself first; none for an empty text. */
  find(query: string): FoundFood[];
  /**
   * "Save staples": writes only what the cook changed since `setUp` (the staples set up when the page
   * started), so what another device did to the others meanwhile stays: an id new in `chosen` is
   * always there, one missing from it no staple any more (one with an amount or a date stays in the
   * stock), in one change. @returns the way back, or undefined when nothing could be written.
   */
  save(chosen: readonly string[], setUp: readonly string[]): Promise<TakeBack | undefined>;
  /**
   * "It's gone": out of the stock, still a staple, and in a shared space on its shopping list. In a
   * space on this device only nothing is put on the list: each native app has files of its own, so no
   * app would show it. `onList` says which; undefined when nothing could be written.
   */
  gone(id: string): Promise<{ onList: boolean; takeBack: TakeBack } | undefined>;
  /** "It's there again", by hand; the entry on the list stays. */
  thereAgain(id: string): Promise<TakeBack | undefined>;
}

export function createStaples(options: {
  space: StockSpace;
  catalogue: () => ReadonlyMap<string, IngredientRecord>;
  /** The items of the shown space that the catalogue knows. */
  stock: () => readonly StockRecord[];
  lang: Lang;
  now: () => string;
  newId: () => string;
}): Staples {
  const { space, catalogue, stock, lang } = options;
  const out = (): OutStaple[] => {
    const { records, list } = space.state();
    return outStaples(records, list).filter(({ key }) => catalogue().has(key));
  };
  const nameOf = (id: string): string | undefined => {
    const record = catalogue().get(id);
    return record === undefined ? undefined : displayName(record, lang);
  };
  const known = (ids: readonly string[]): string[] => ids.filter((id) => catalogue().has(id));

  /** Undo of one record's change, in the space it went to. */
  const back =
    (undo: StockUndo, spaceId: string): TakeBack =>
    async () =>
      (await space.change((records) => restoreEdit(records, undo), { spaceId })).ok;

  return {
    now: () => [
      // A thing kept in batches is one staple.
      ...[...new Set(stapleIds(stock()))].map((id) => ({ id, state: 'there' as const })),
      ...out().map(({ key, onList }) => ({
        id: key,
        state: onList ? ('gone-on-list' as const) : ('gone' as const),
      })),
    ],
    start() {
      const gone = out().map(({ key }) => key);
      return {
        offered: known(listedStaples(stock(), gone)),
        chosen: known([...new Set(initialStaples(stock(), gone))]),
        setUp: known([...new Set([...stapleIds(stock()), ...gone])]),
      };
    },
    find(query) {
      if (query.trim() === '') return [];
      const rows = [...catalogue().values()].map((record) => ({
        ingredient: record.id,
        name: displayName(record, lang),
        band: 'none' as const,
        with: [],
        proven: [],
      }));
      return searchRows(rows, (id) => catalogue().get(id), query, lang).map((row) => ({
        id: row.ingredient,
        name: row.name,
        ...(row.alias === undefined ? {} : { alias: row.alias }),
      }));
    },
    async save(chosen, setUp) {
      const added = known(chosen).filter((id) => !setUp.includes(id));
      const dropped = setUp.filter((id) => !chosen.includes(id));
      const done = await space.change((records) => staplesEdit(records, added, dropped));
      if (!done.ok) return undefined;
      return async () =>
        (
          await space.change((records) => restoreStaplesEdit(records, done.outcome), {
            spaceId: done.spaceId,
          })
        ).ok;
    },
    async gone(id) {
      const name = nameOf(id);
      if (name === undefined || !stapleIds(stock()).includes(id)) return undefined;
      if (space.state().space?.deviceOnly === true) {
        const out = await space.change((records) => goneEdit(records, id, options.now()));
        return out.ok ? { onList: false, takeBack: back(out.outcome, out.spaceId) } : undefined;
      }
      const done = await markGoneIn(space, goneListing, { name, ingredientId: id }, options);
      return done.ok ? { onList: true, takeBack: async () => (await done.undo()).ok } : undefined;
    },
    async thereAgain(id) {
      const done = await space.change((records) => tickEdit(records, id, true));
      if (!done.ok || done.outcome === undefined) return undefined;
      return back(done.outcome, done.spaceId);
    },
  };
}

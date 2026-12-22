// "Cooking now" without a screen (the web app's #/cook/now, docs/behaviour.md#cooking-now): the pan,
// kept in the preferences file as the web app's draft (`panDraft`, never in the stock), every
// ingredient of the catalogue ranked by its fit with the pan (`rankPan`, the web app's ranking),
// the search and the sections (`listedRows`, `sectionsOf`), when to add (`stageText`) and what
// the pan may still need (`tasteView`). The filter "Without meat and fish" holds as on the web.
// Nothing is judged here. No `gi://`, so Node tests run it.
import { inStageOrder, type Lang } from '@culina/engine';
import {
  ADD_STAGE_TABLE,
  AFFINITIES,
  belowOf,
  knownWithoutMeatAndFish,
  listedRows,
  offeredIngredients,
  panDraft,
  rankPan,
  readPan,
  stageText,
  stapleIds,
  tasteView,
  withAdded,
  withRestored,
  withUndone,
  withoutId,
  type CookingRow,
  type IngredientRecord,
  type OfferedIngredients,
  type Ranking,
  type StageText,
  type StockRecord,
  type Strings,
  type TasteView,
} from '@culina/app/core';
import type { Flavour } from './flavour';

/** The key of the pan in the preferences file. */
export const PAN_PREF = 'culina.cookingNow';

export interface CookingNowView {
  /** What is in the pan, in the order it goes in (the add-stage table), else as ticked. */
  pan: { id: string; name: string }[];
  /** Whether the list is ranked: the pan holds something the data or the kitchen table knows. */
  ranked: boolean;
  /** The quiet line above the list, if any. */
  note?: 'empty-pan' | 'loading' | 'not-loaded' | 'unknown';
  /** With "Without meat and fish" set: how many ingredients the catalogue cannot tell were left out. */
  meatFree?: { unknown: number };
  /** The rows the list shows, ranked or by name; a search keeps only what matches. */
  rows: CookingRow[];
  /** Foods of one family or flavour entity are listed once (said under the list). */
  grouped: boolean;
  /** What the pan may still need; undefined with an empty pan. */
  needs?: TasteView;
}

export interface CookingNow {
  /** The pan's ingredients as ticked, each one the catalogue knows. */
  pan(): string[];
  add(id: string): void;
  /** Takes it out. @returns its place, for Undo. */
  remove(id: string): number;
  /** Undo of `remove`: back at its place. */
  restore(id: string, index: number): void;
  /** Empties the pan. @returns the pan from before, for Undo. */
  startOver(): string[];
  /** Undo of `startOver`: the pan from before, then what was ticked since. */
  undoStartOver(before: readonly string[]): void;
  view(query: string): CookingNowView;
  /** When an ingredient goes into the pan; undefined where the table has no stage. */
  stageOf(id: string): StageText | undefined;
}

export function createCookingNow(options: {
  catalogue: () => ReadonlyMap<string, IngredientRecord>;
  flavour: Flavour;
  lang: Lang;
  stages: Strings['stages'];
  prefs: { get(key: string): string | null; set(key: string, value: string): boolean };
  /** "Without meat and fish" of the one dish filter. */
  meatFree: () => boolean;
  /** The stock of the shown space: its staples rank an offer of "What it may still need" first. */
  stock: () => readonly StockRecord[];
}): CookingNow {
  const { flavour, lang } = options;
  const recordOf = (id: string): IngredientRecord | undefined => options.catalogue().get(id);
  let offered: { catalogue: unknown; meatFree: boolean; value: OfferedIngredients } | undefined;
  let ranked: { key: string; offer: OfferedIngredients; ranking: Ranking } | undefined;
  let below: { catalogue: unknown; value: ReturnType<typeof belowOf> } | undefined;

  const belowNow = (): ReturnType<typeof belowOf> => {
    const catalogue = options.catalogue();
    if (below?.catalogue !== catalogue) below = { catalogue, value: belowOf(catalogue.values()) };
    return below.value;
  };
  const read = (): string[] => {
    let value: unknown;
    try {
      value = JSON.parse(options.prefs.get(PAN_PREF) ?? 'null');
    } catch {
      value = undefined;
    }
    return readPan(value);
  };
  // An id nothing knows is kept, as on the web, and never shown.
  const pan = (): string[] => read().filter((id) => recordOf(id) !== undefined);
  const keep = (ids: readonly string[]): void =>
    void options.prefs.set(PAN_PREF, JSON.stringify(panDraft(ids)));

  const offeredNow = (meatFree: boolean): OfferedIngredients => {
    const catalogue = options.catalogue();
    if (offered?.catalogue !== catalogue || offered.meatFree !== meatFree)
      offered = {
        catalogue,
        meatFree,
        value: offeredIngredients([...catalogue.values()], meatFree, recordOf, belowNow(), lang),
      };
    return offered.value;
  };

  return {
    pan,
    add: (id) => keep(withAdded(read(), id)),
    remove(id) {
      const ids = read();
      keep(withoutId(ids, id));
      return ids.indexOf(id);
    },
    restore: (id, index) => keep(withRestored(read(), id, index)),
    startOver() {
      const before = read();
      keep([]);
      return before;
    },
    undoStartOver: (before) => keep(withUndone(before, read())),
    view(query) {
      const names = flavour.names();
      const lines = pan().map((id) => ({ ingredient: id, name: names.nameOf(id) }));
      const meatFree = options.meatFree();
      const offer = offeredNow(meatFree);
      // Before the flavour data is read the kitchen table ranks alone, as on the web while it loads.
      const loaded = flavour.peek();
      // The ranking is over every entry; a search only narrows it, so it is kept per pan.
      const key = JSON.stringify([
        lines.map((l) => l.ingredient),
        meatFree,
        flavour.isRead(),
        loaded !== undefined,
      ]);
      // The catalogue comes after start (`session.open`): a new one is a new offer, ranked again.
      if (ranked?.key !== key || ranked.offer !== offer)
        ranked = { key, offer, ranking: rankPan(lines, offer.records, loaded, names, AFFINITIES) };
      const { ranking } = ranked;
      const listed = listedRows(ranking, query, {
        recordOf,
        loaded,
        parentOf: names.parentOf,
        // The native app has no notebook: every ingredient is the catalogue's.
        isOwn: () => false,
        lang,
      });
      const note: CookingNowView['note'] =
        lines.length === 0
          ? 'empty-pan'
          : !flavour.isRead()
            ? 'loading'
            : loaded === undefined
              ? 'not-loaded'
              : !ranking.known
                ? 'unknown'
                : undefined;
      const order = inStageOrder(
        lines.map((line) => line.ingredient),
        ADD_STAGE_TABLE,
        names.parentOf,
      );
      return {
        pan: order.map((id) => ({ id, name: names.nameOf(id) })),
        ranked: ranking.known,
        ...(note === undefined ? {} : { note }),
        ...(meatFree ? { meatFree: { unknown: offer.unknown } } : {}),
        rows: listed.rows,
        grouped: listed.grouped,
        ...(lines.length === 0
          ? {}
          : {
              needs: tasteView(lines, names, AFFINITIES, {
                staples: new Set(stapleIds(options.stock())),
                ...(meatFree
                  ? {
                      allowed: (id: string) => knownWithoutMeatAndFish(id, recordOf, belowNow()),
                    }
                  : {}),
              }),
            }),
      };
    },
    stageOf: (id) => stageText(id, flavour.names().parentOf, options.stages, lang),
  };
}

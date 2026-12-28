// What "Cooking now" shows, worked out from the pan: which ingredients are offered (the dish
// filter's "Without meat and fish" holds here too), how each fits with the pan in bands
// (`fitView`, src/pairing/view.ts), the search over every name, and the pages of the list. Pure
// but for the lookups and names it is given.
import type { FitBand, Lang } from '@culina/engine';
import { chainOf, type AffinityTable } from '../pairing/affinity';
import type { LoadedPairings } from '../pairing/load';
import {
  entityOf,
  fitView,
  namesBetter,
  outsidePan,
  type FitRow,
  type PairingNames,
} from '../pairing/view';
import type { Below, Lookup } from '../characters/classes';
import type { IngredientRecord } from '../records';
import { compareNameRank, nameRank } from '../shared/name-rank';
import { displayName, foundThrough } from '../shared/names';
import { ingredientMeatFree } from '../characters/ingredient-meat-free';

/** How many rows a search shows at first and adds with each "Show more". */
export const PAGE = 40;

export interface Offered {
  records: IngredientRecord[];
  /** Left out because the ingredient is meat, fish or another food of an animal's body. */
  meatOrFish: number;
  /** Left out because the catalogue cannot tell whether it is (the filter leaves such out too). */
  unknown: number;
}

/**
 * The ingredients the screen may offer, by name in the language. With "Without meat and fish" on,
 * those the filter judges as without meat and fish: meat and fish are left out, and so is what the
 * catalogue cannot tell, as the filter leaves out a dish it cannot tell.
 */
export const offeredIngredients = (
  records: readonly IngredientRecord[],
  meatFree: boolean,
  lookup: Lookup,
  below: Below,
  lang: Lang,
): Offered => {
  const out: Offered = { records: [], meatOrFish: 0, unknown: 0 };
  for (const record of records) {
    const judged = meatFree ? ingredientMeatFree(record.id, lookup, below) : true;
    if (judged === true) out.records.push(record);
    else if (judged === false) out.meatOrFish += 1;
    else out.unknown += 1;
  }
  out.records.sort(
    (a, b) =>
      displayName(a, lang).localeCompare(displayName(b, lang), lang, { sensitivity: 'base' }) ||
      (a.id < b.id ? -1 : 1),
  );
  return out;
};

export interface CookingRow extends FitRow {
  /** The name it was found through, when the search matched a name in another language. */
  alias?: string;
}

export interface Ranking {
  /** Whether the flavour data knows an ingredient of the pan. */
  known: boolean;
  /** The ranked rows (strong, some, little), then those the data cannot speak for. */
  rows: CookingRow[];
}

/**
 * Every offered ingredient with its fit to the pan. Without loaded data, or with an empty pan, every
 * row has the band `none`, in the order given.
 */
export const rankPan = (
  pan: readonly { ingredient: string; name: string }[],
  offered: readonly IngredientRecord[],
  loaded: LoadedPairings | undefined,
  names: PairingNames,
  table: AffinityTable,
): Ranking => {
  if (pan.length === 0) {
    // What the pan holds is left out as `fitView` leaves it out: itself, its group and its members.
    const ids = outsidePan(
      pan,
      offered.map((record) => record.id),
      names.parentOf,
    );
    return {
      known: false,
      rows: ids.map((id) => ({
        ingredient: id,
        name: names.nameOf(id),
        band: 'none' as FitBand,
        with: [],
        proven: [],
      })),
    };
  }
  return fitView(
    pan,
    offered.map((record) => record.id),
    loaded,
    names,
    table,
  );
};

/**
 * The rows whose ingredient has a name that matches the text, in every language, the food itself
 * first (`nameRank`), whatever its fit; the row of a name found through another language says which.
 * Of a group and the kinds shown under its very name ("Tomatoes", the many "Milch" of the
 * catalogue) only the group is listed: nothing on the row tells them apart, and in the finder the
 * group counts for each. An empty text keeps every row, in the order given.
 */
export const searchRows = (
  rows: readonly CookingRow[],
  recordOf: (id: string) => IngredientRecord | undefined,
  text: string,
  lang: Lang,
): CookingRow[] => {
  if (text.trim() === '') return [...rows];
  const found = rows.flatMap((row) => {
    const record = recordOf(row.ingredient);
    const at = record === undefined ? undefined : nameRank(record, text, lang);
    return record === undefined || at === undefined ? [] : [{ row, record, at }];
  });
  const nameOf = new Map(found.map((f) => [f.row.ingredient, displayName(f.record, lang)]));
  const parentOf = (id: string): string | undefined => recordOf(id)?.parentId;
  const groups = new Set(found.map((f) => f.record.parentId));
  return found
    .filter(
      ({ record }) =>
        !chainOf(record.id, parentOf)
          .slice(1)
          .some((id) => nameOf.get(id) === nameOf.get(record.id)),
    )
    .sort(
      (a, b) =>
        compareNameRank(a.at, b.at, {
          a: groups.has(a.record.id),
          b: groups.has(b.record.id),
        }) ||
        // Alike so far ("Äpfel" and "Apfel"): the group, which counts for each of its kinds.
        Number(a.record.parentId !== undefined) - Number(b.record.parentId !== undefined) ||
        displayName(a.record, lang).localeCompare(displayName(b.record, lang), lang) ||
        (a.record.id < b.record.id ? -1 : 1),
    )
    .map(({ row, record }) => {
      const through = foundThrough(record, text);
      return through !== undefined && through.name !== displayName(record, lang)
        ? { ...row, alias: through.name }
        : row;
    });
};

/**
 * One row per flavour entity, for the list without a search: the catalogue holds twenty kinds of
 * milk and the data one entity for them, so they would fill the list with one fit. Of the rows of
 * an entity the one that names it best stays (a group before a single food, then the shortest
 * id), at its place; the others are found by the search. A row without an entity, one the cook's
 * table pairs with the pan (it is named for that) and the cook's own ingredients (`isOwn`), stay.
 */
export const onePerEntity = (
  rows: readonly CookingRow[],
  loaded: LoadedPairings | undefined,
  parentOf: PairingNames['parentOf'],
  isOwn: (id: string) => boolean,
): CookingRow[] => {
  if (loaded === undefined) return [...rows];
  const entityOfRow = (row: CookingRow): number | undefined =>
    isOwn(row.ingredient) || row.proven.length > 0
      ? undefined
      : entityOf(row.ingredient, loaded, parentOf);
  const best = new Map<number, string>();
  for (const row of rows) {
    const entity = entityOfRow(row);
    const known = entity === undefined ? undefined : best.get(entity);
    if (entity !== undefined && (known === undefined || namesBetter(row.ingredient, known)))
      best.set(entity, row.ingredient);
  }
  return rows.filter((row) => {
    const entity = entityOfRow(row);
    return entity === undefined || best.get(entity) === row.ingredient;
  });
};

/**
 * Of the rows the project's own table pairs with the pan, the group only: when "Peppers, hot chili"
 * is there, its red, green and sun-dried kinds are not listed beside it (a search finds each). Rows
 * the table does not pair stay.
 */
export const onePerFamily = (
  rows: readonly CookingRow[],
  parentOf: PairingNames['parentOf'],
): CookingRow[] => {
  const proven = new Set(rows.filter((r) => r.proven.length > 0).map((r) => r.ingredient));
  return rows.filter(
    (row) =>
      row.proven.length === 0 ||
      !chainOf(row.ingredient, parentOf)
        .slice(1)
        .some((id) => proven.has(id)),
  );
};

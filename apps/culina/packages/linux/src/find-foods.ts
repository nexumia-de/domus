// The search over the ingredient catalogue without a screen, for the pages that list foods to switch
// on or tick (Stock, "Set up your staples"). What matches and in which order is the web app's
// `searchRows`. No `gi://`, so Node tests run it.
import type { Lang } from '@culina/engine';
import { displayName, searchRows, type CookingRow, type IngredientRecord } from '@culina/app/core';

/** A food a search found, and the name it was found through, if another. */
export interface FoundFood {
  id: string;
  name: string;
  alias?: string;
}

/**
 * The catalogue's foods with a name that matches, the food itself first; none for an empty text.
 * `searchRows` lists of a group and its kinds of the very same name only the group (the many "Milch"
 * of the catalogue). A kind in `keep` that matches is listed all the same, right under the row that
 * bears its name.
 */
export function findFoods(
  catalogue: ReadonlyMap<string, IngredientRecord>,
  query: string,
  lang: Lang,
  keep: ReadonlySet<string> = new Set(),
): FoundFood[] {
  if (query.trim() === '') return [];
  const rowOf = (record: IngredientRecord): CookingRow => ({
    ingredient: record.id,
    name: displayName(record, lang),
    band: 'none',
    with: [],
    proven: [],
  });
  const search = (rows: readonly CookingRow[]): CookingRow[] =>
    searchRows(rows, (id) => catalogue.get(id), query, lang);
  const found = search([...catalogue.values()].map(rowOf));
  const listed = new Set(found.map((row) => row.ingredient));
  for (const id of keep) {
    const record = catalogue.get(id);
    if (record === undefined || listed.has(id)) continue;
    // Alone it has no group beside it that would stand for it.
    for (const row of search([rowOf(record)])) {
      const group = found.findIndex((other) => other.name === row.name);
      found.splice(group < 0 ? found.length : group + 1, 0, row);
    }
  }
  return found.map(({ ingredient, name, alias }) => ({
    id: ingredient,
    name,
    ...(alias === undefined ? {} : { alias }),
  }));
}

// The rows of My dishes under Mine: the user's own dishes in one plain list and, above it, the
// favourites, own and shipped (shared/notebook-rows.ts searches both). The other shipped dishes are
// on Dishes, not here (docs/decisions/sauces-are-parts.md). Pure: no
// DOM; the words for a course and a cuisine come in.
import { bothOrigins } from '../browse/list-view';
import type { DishEntry } from '../browse/entry';
import type { DishRecord } from '../records';
import { hashFor } from '../router';
import type { NotebookRow } from '../shared/notebook-rows';

export interface DishLabels {
  course(course: string): string;
  cuisine(cuisine: string): string;
  /** "cooked 3 Nov 2026" for the kept day, `YYYY-MM-DD` in. */
  cooked?(date: string): string;
  /** "My dish", on an own favourite while the favourites hold shipped ones too. */
  own?: string;
}

const metaOf = (
  labels: DishLabels,
  course: string | undefined,
  cuisine: string | undefined,
  cooked: string | undefined,
  origin?: string,
): string =>
  [
    course === undefined ? undefined : labels.course(course),
    cuisine === undefined ? undefined : labels.cuisine(cuisine),
    origin,
    cooked === undefined || labels.cooked === undefined ? undefined : labels.cooked(cooked),
  ]
    .filter((part): part is string => part !== undefined)
    .join(' · ');

/**
 * A row per dish of the notebook, in its order; the muted line holds course, cuisine and the day
 * the dish was last cooked, where one is kept (`cooked`: by family, docs/data-model.md).
 */
export const dishRows = (
  own: readonly DishRecord[],
  labels: DishLabels,
  cooked: ReadonlyMap<string, string> = new Map(),
): NotebookRow[] =>
  own.map((d): NotebookRow => ({
    origin: 'own',
    id: d.id,
    name: d.name,
    meta: metaOf(labels, d.course, d.cuisine, cooked.get(d.version.family)),
    href: hashFor('dishes', d.id),
  }));

/**
 * A row per favourite, own or shipped, by name.
 *
 * @param entries - Every dish the app knows; those without the mark are left out.
 * @param cooked - The day a dish was last cooked, by entry key (`cookedDaysByKey`).
 */
export const favouriteRows = (
  entries: readonly DishEntry[],
  labels: DishLabels,
  lang: string,
  cooked: ReadonlyMap<string, string> = new Map(),
): NotebookRow[] => {
  const marked = entries.filter((e) => e.favourite === true);
  const mixed = bothOrigins(marked);
  return marked
    .map((e): NotebookRow => ({
      origin: e.origin,
      id: e.id,
      name: e.name,
      meta: metaOf(
        labels,
        e.course,
        e.cuisine,
        cooked.get(e.key),
        mixed && e.origin === 'own' ? labels.own : undefined,
      ),
      href: e.href,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
};

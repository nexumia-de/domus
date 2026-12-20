// The input of today's ideas as the notebook has it now (./ideas.ts draws them): the entries, the
// days dishes were cooked, the verdicts and the season table, read once per draw.
import { dishEntries } from '../../browse/entries';
import type { DishEntry } from '../../browse/entry';
import { currentDishFilter } from '../../browse/filter';
import { currentLang } from '../../classics/lang';
import { catalogueEntries, ingredientLabel } from '../../classics/names';
import { cookedDaysByKey } from '../../dishes/cooked-days';
import { cravingsOffered } from '../../dishes/cravings';
import { walkIdeas, type Walked } from '../../dishes/walk';
import { withoutShoppingNow } from '../../dishes/without-shopping';
import {
  cookedByFamily,
  cookedDishes,
  getIngredient,
  listDishes,
  today,
  notebook,
  verdictOf,
} from '../../notebook';
import { monthOf, seasonNames } from '../../season/dish';
import { produceOfClassic, produceOfDish } from '../../season/produce';
import { SEASONS } from '../../season/table';
import { dishClassics } from '../../classics/content';

/** The names of the produce of an entry that is harvested in the month of `day`. */
const seasonOfEntry = (day: string): ((entry: DishEntry) => string[]) => {
  const lang = currentLang();
  const month = monthOf(day);
  const classics = new Map(dishClassics().map((c) => [c.id, c]));
  const dishes = new Map(listDishes().map((d) => [d.id, d]));
  const nb = notebook();
  const names = {
    parentOf: (id: string) => (getIngredient(id) ?? catalogueEntries().get(id))?.parentId,
    nameOf: (id: string) => ingredientLabel(id, lang),
  };
  // Each entry is asked once per draw, however many rounds the draw goes through.
  const known = new Map<string, string[]>();
  return (entry) => {
    const kept = known.get(entry.key);
    if (kept !== undefined) return kept;
    const classic = entry.origin === 'shipped' ? classics.get(entry.id) : undefined;
    const dish = entry.origin === 'own' ? dishes.get(entry.id) : undefined;
    const lines =
      classic !== undefined
        ? produceOfClassic(classic)
        : dish !== undefined
          ? produceOfDish(nb, dish)
          : [];
    const found = seasonNames(lines, month, SEASONS, names);
    known.set(entry.key, found);
    return found;
  };
};

/** The ideas for today as the notebook has them now. */
export const ideasNow = (from: number, count: number, cravings: readonly string[]): Walked => {
  const filter = currentDishFilter();
  const day = today();
  // "Without shopping" may give a frame another filling, so the entries are read after it, as the
  // list below does.
  const noShopping = filter.noShopping === true ? withoutShoppingNow() : undefined;
  const entries = dishEntries();
  const verdicts = new Map(
    entries.flatMap((e) => {
      const v = verdictOf(e.origin, e.id);
      return v === undefined ? [] : [[e.key, v.verdict] as const];
    }),
  );
  return walkIdeas(
    {
      entries,
      filter,
      ...(noShopping === undefined ? {} : { noShopping }),
      today: day,
      cooked: cookedDaysByKey(listDishes(), cookedByFamily(), cookedDishes().shipped),
      verdicts,
      cravings,
      inSeason: seasonOfEntry(day),
    },
    from,
    count,
  );
};

/** The cravings at least one dish fits, so that no chip finds nothing on its own. */
export const cravingsHere = (): string[] => cravingsOffered(dishEntries());

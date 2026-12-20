// "This can become" over the dishes of the notebook and the shipped ones (src/dishes/become.ts):
// the lines are read from the records as the season table reads them (src/season/produce.ts).
// A dish that is not for me is left out.
import { dishEntries } from '../../browse/entries';
import { dishClassics } from '../../classics/content';
import { catalogueEntries } from '../../classics/names';
import { canBecome, type Becomes } from '../../dishes/become';
import { getIngredient, listDishes, notebook, verdictOf } from '../../notebook';
import { produceOfClassic, produceOfDish } from '../../season/produce';

/** The dishes that use what is in the pan, best first. */
export const becomeNow = (pan: readonly string[], limit = 5): Becomes[] => {
  const classics = new Map(dishClassics().map((c) => [c.id, c]));
  const dishes = new Map(listDishes().map((d) => [d.id, d]));
  const nb = notebook();
  const catalogue = catalogueEntries();
  const entries = dishEntries().filter((e) => verdictOf(e.origin, e.id)?.verdict !== 'not-for-me');
  const lines = new Map<string, string[]>();
  for (const e of entries) {
    const classic = e.origin === 'shipped' ? classics.get(e.id) : undefined;
    const dish = e.origin === 'own' ? dishes.get(e.id) : undefined;
    const found =
      classic !== undefined
        ? produceOfClassic(classic)
        : dish !== undefined
          ? produceOfDish(nb, dish)
          : [];
    lines.set(
      e.key,
      found.flatMap((l) => (l.ingredient === undefined ? [] : [l.ingredient])),
    );
  }
  const ancestors = (id: string): string[] => {
    const out: string[] = [];
    for (let at: string | undefined = id; at !== undefined && !out.includes(at);) {
      out.push(at);
      at = (getIngredient(at) ?? catalogue.get(at))?.parentId;
    }
    return out;
  };
  return canBecome(entries, lines, pan, ancestors, limit);
};

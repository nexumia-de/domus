// "This can become" over the dishes of the notebook and the shipped ones (src/dishes/become.ts):
// the lines are read from the records as the season table reads them (src/season/produce.ts).
// A dish that is not for me is left out, and with "Without meat and fish" on every dish not known
// to be without (src/dishes/offered.ts). The staples (or the preselection before they are set up) and kitchen
// water are what the kitchen has anyway.
import { dishEntries } from '../../browse/entries';
import { dishClassics } from '../../classics/content';
import { catalogueEntries } from '../../classics/names';
import { canBecome, type Becomes } from '../../dishes/become';
import { offeredNow } from '../../dishes/offered-now';
import { KITCHEN_WATER } from '../../characters/table';
import { isMinor, offerRoleOf } from '../../pairing/roles';
import type { IngredientRecord } from '../../records';
import { getIngredient, listDishes, listGoneStaples, listStock, notebook } from '../../notebook';
import { initialStaples } from '../../stock/staples';
import { produceOfClassic, produceOfDish } from '../../season/produce';

/** The dishes that use what is in the pan, best first. */
export const becomeNow = (pan: readonly string[], limit = 5): Becomes[] => {
  const classics = new Map(dishClassics().map((c) => [c.id, c]));
  const dishes = new Map(listDishes().map((d) => [d.id, d]));
  const nb = notebook();
  const catalogue = catalogueEntries();
  const entries = dishEntries().filter(offeredNow());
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
  const kitchen = [
    ...initialStaples(
      listStock(),
      listGoneStaples().map((s) => s.ref.id),
    ),
    ...KITCHEN_WATER,
  ];
  const lookup = (id: string): IngredientRecord | undefined =>
    getIngredient(id) ?? catalogue.get(id);
  return canBecome(entries, lines, pan, ancestors, limit, kitchen, (id) =>
    isMinor(offerRoleOf(id, lookup)),
  );
};

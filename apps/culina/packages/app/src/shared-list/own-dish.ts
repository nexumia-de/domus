// An own dish as the hand-over to the shopping list reads it: written out as ingredients with the
// amounts its page shows, for the portions and the fillings shown (roadmap goal 11, issue 226). The
// runs of each component are the page's own (`dishRuns`), so the list never gets another amount
// than the cook reads; a component ready in stock is not bought for, nor what is below it. Pure.
import type { Amount, MakeableDish } from '@culina/engine';
import { lineRows } from '../components/lines';
import { dishRuns } from '../components/steps-view';
import { slotRows } from '../dishes/slots';
import type { DishRecord, Notebook } from '../records';

/**
 * What is asked of a line: pieces as pieces (a shop sells eggs, not grams of egg), anything else in
 * grams as on the page, and as written where it cannot be weighed.
 */
const askedAmount = (
  written: { value: number; unit: string } | undefined,
  g: number | undefined,
  times: number,
): Amount | undefined => {
  if (
    written !== undefined &&
    written.unit !== 'percent' &&
    (written.unit === 'count' || g === undefined)
  )
    return { value: written.value * times, unit: written.unit as Amount['unit'] };
  return g === undefined ? undefined : { value: g * times, unit: 'g' };
};

/**
 * The dish as one list of ingredient lines for the finder (`dishReport`), optional slots left out.
 *
 * @param nb - The notebook.
 * @param dish - The dish as shown, with any filling swapped for now applied.
 * @param portions - The portions shown.
 * @param ready - Whether a made batch of a component is in stock, as on the page.
 */
export const ownDishLines = (
  nb: Notebook,
  dish: DishRecord,
  portions: number,
  ready: (componentId: string) => boolean,
): MakeableDish => {
  const asked = { ...dish, slots: dish.slots.filter((s) => s.optional !== true) };
  const slots: MakeableDish['slots'][number][] = [];
  const add = (role: string, id: string, amount: Amount | undefined): void => {
    slots.push({
      role,
      ref: { kind: 'ingredient', id },
      ...(amount === undefined ? {} : { amount }),
    });
  };
  for (const run of dishRuns(nb, asked, portions, ready)) {
    if (run.ready) continue;
    const rows = lineRows(nb, run.component);
    run.component.lines.forEach((line, i) => {
      if (line.ref.kind !== 'ingredient') return;
      const g = rows.ok ? rows.rows[i]?.g : undefined;
      add(line.role ?? '', line.ref.id, askedAmount(line.amount, g, run.runs));
    });
  }
  const own = slotRows(nb, asked, portions);
  asked.slots.forEach((slot, i) => {
    if (slot.ref.kind !== 'ingredient') return;
    add(slot.role, slot.ref.id, askedAmount(slot.amount, own[i]?.perPortionG, portions));
  });
  return { id: dish.id, name: dish.name, version: dish.version, slots };
};

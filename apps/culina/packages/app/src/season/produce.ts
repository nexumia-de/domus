// The ingredient lines of a dish that the season table is asked about, for the entries of the
// lists (today's ideas): the same lines the dish page asks about (`seasonNames`, src/season/dish.ts),
// read from the record instead of the shown dish, so that no amount, nutrition or step is worked
// out for a dish that is only a candidate. A shipped dish: the lines of its components and the
// slots that are not optional. A dish of the notebook: its ingredient slots that are not optional
// and the lines of the components its slots name, all the way down. Pure: the records come in.
import { deriveClassic } from '@culina/engine';
import type { Classic } from '@culina/engine';
import type { DishRecord, Notebook } from '../records';
import type { SeasonLine } from './dish';

const shipped = new WeakMap<Classic, readonly SeasonLine[]>();

/** The lines of a shipped dish as the dish page asks the table; none when it cannot be derived. */
export const produceOfClassic = (classic: Classic): readonly SeasonLine[] => {
  const kept = shipped.get(classic);
  if (kept !== undefined) return kept;
  const derived = deriveClassic(classic, { lang: 'en' });
  const lines: SeasonLine[] = derived.ok
    ? [
        ...derived.components.flatMap((c) => c.lines).map((line) => ({ ...line, optional: false })),
        ...derived.dish.slots.map((slot) => ({ ...slot, optional: slot.optional === true })),
      ].map((line) => ({
        ...(line.ref?.kind === 'ingredient' ? { ingredient: line.ref.id } : {}),
        optional: line.optional,
      }))
    : [];
  shipped.set(classic, lines);
  return lines;
};

/** The lines of a component and of the components below it; a component met again adds nothing. */
const componentLines = (nb: Notebook, id: string, seen: Set<string>): SeasonLine[] => {
  if (seen.has(id)) return [];
  seen.add(id);
  const component = nb.components.find((c) => c.id === id);
  if (component === undefined) return [];
  return component.lines.flatMap((l) =>
    l.ref.kind === 'ingredient'
      ? [{ ingredient: l.ref.id, optional: false }]
      : componentLines(nb, l.ref.id, seen),
  );
};

/** The lines of a dish of the notebook as the dish page asks the table. */
export const produceOfDish = (nb: Notebook, dish: DishRecord): readonly SeasonLine[] =>
  dish.slots.flatMap((slot) =>
    slot.ref.kind === 'ingredient'
      ? [{ ingredient: slot.ref.id, optional: slot.optional === true }]
      : slot.optional === true
        ? []
        : componentLines(nb, slot.ref.id, new Set<string>()),
  );

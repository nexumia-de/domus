// The second source of "New, but close" (docs/behaviour.md, Today's ideas; issue 70): a frame with a
// variation that went well, offered with one option changed that was not cooked yet. Which options a
// variation has is read from its components, never stored: a component kept from a recipe names it
// (`x-origin.classic`), an ingredient of the frame is the one line of its component. A slot the cook
// edited beyond that is not known, and nothing is claimed about it. Pure.
import { pickText, slotAlternatives } from '@culina/engine';
import type { Classic, Lang } from '@culina/engine';
import type { DishEntry } from '../browse/entry';
import type { ComponentRecord, DishRecord } from '../records';
import { filled, type Filling } from './fillings';
import { unit, type OptionToTry } from './ideas';

export interface VariationSeen {
  entry: DishEntry;
  dish: DishRecord;
  /** The verdict on it is "Good". */
  good: boolean;
  /** It was cooked: a day is kept, or a verdict. */
  cooked: boolean;
}

type ComponentOf = (id: string) => ComponentRecord | undefined;
type Option = NonNullable<Classic['components']>[number];

/** The options of every slot with a choice, the shipped one first. */
const optionsOf = (frame: Classic): Map<number, Option[]> =>
  new Map(
    frame.slots.flatMap((slot, index) => {
      const others = slotAlternatives(frame, slot);
      const own = (frame.components ?? []).find(
        (c) => slot.ref?.kind === 'component' && c.id === slot.ref.id,
      );
      return own === undefined || others.length === 0 ? [] : [[index, [own, ...others]] as const];
    }),
  );

const recipeOf = (component: ComponentRecord): unknown => {
  const origin = (component as unknown as Record<string, unknown>)['x-origin'];
  return typeof origin === 'object' && origin !== null
    ? (origin as Record<string, unknown>)['classic']
    : undefined;
};

const isOption = (component: ComponentRecord, option: Option): boolean =>
  option.from === undefined
    ? option.lines.length === 1 &&
      component.lines.length === 1 &&
      component.lines[0]?.ref.id === option.lines[0]?.ref?.id
    : recipeOf(component) === option.from.recipe;

/** Per slot with a choice the option the variation has in it; a slot that is not known is left out. */
export const fillingOf = (
  frame: Classic,
  dish: DishRecord,
  componentOf: ComponentOf,
): Map<number, string> => {
  const out = new Map<number, string>();
  for (const [index, options] of optionsOf(frame)) {
    const slot = dish.slots[index];
    if (slot?.ref.kind !== 'component' || slot.role !== frame.slots[index]?.role) continue;
    const component = componentOf(slot.ref.id);
    const option =
      component === undefined ? undefined : options.find((o) => isOption(component, o));
    if (option !== undefined) out.set(index, option.id);
  }
  return out;
};

/**
 * A variation that went well with one option changed, or undefined: when no variation went well,
 * when every option was cooked, or when the ones left do not fit.
 *
 * @param frame - The frame as shipped, with its alternatives.
 * @param variations - The cook's variations of it.
 * @param frameCooked - The frame itself was cooked; which filling is not kept, so the shipped one
 *   counts as cooked.
 * @param fits - Whether the frame with the filling may be offered (the filter, the cravings).
 * @param seed - The day; the same day offers the same option.
 */
export const variationOption = (
  frame: Classic,
  variations: readonly VariationSeen[],
  frameCooked: boolean,
  componentOf: ComponentOf,
  fits: (cooked: Classic) => boolean,
  seed: string,
  lang: Lang,
): { like: DishEntry; option: OptionToTry } | undefined => {
  if (!variations.some((v) => v.good)) return undefined;
  const slots = optionsOf(frame);
  const shipped = new Map([...slots].map(([index, options]) => [index, options[0]?.id ?? '']));
  const seen = variations.map((v) => ({ ...v, filling: fillingOf(frame, v.dish, componentOf) }));
  const known = new Set(
    [
      ...seen.filter((v) => v.cooked || v.good).map((v) => v.filling),
      ...(frameCooked ? [shipped] : []),
    ].flatMap((filling) => [...filling].map(([index, id]) => `${index}=${id}`)),
  );
  const found: { like: DishEntry; option: OptionToTry }[] = [];
  for (const v of seen) {
    if (!v.good) continue;
    for (const [index, options] of slots) {
      // The slot must be known: else "another option" may be the one the variation has.
      if (!v.filling.has(index)) continue;
      for (const option of options) {
        if (known.has(`${index}=${option.id}`)) continue;
        const filling: Filling = new Map([...shipped, ...v.filling, [index, option.id]]);
        const cooked = filled(frame, filling);
        if (cooked === undefined || !fits(cooked)) continue;
        found.push({ like: v.entry, option: { filling, name: pickText(option.name, lang) } });
      }
    }
  }
  return found[Math.floor(unit(`${seed}|${frame.id}`) * found.length)];
};

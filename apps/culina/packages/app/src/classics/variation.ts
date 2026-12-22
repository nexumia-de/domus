// The cook's variations of a shipped dish (docs/behaviour.md#my-variation): the name offered for a
// new one, and which own dishes are one. The link is `basedOn` of the own dish; the list on the
// shipped dish is derived from it, never stored. No DOM.
import type { Classic, Lang } from '@culina/engine';
import { pickText } from '@culina/engine';
import type { DishRecord } from '../records';
import { strings } from '../strings';
import { fillingChoices } from './choices';

/** The longest name a record takes (`$defs/name` of common.schema.json). */
export const NAME_MAX = 120;

/** What the cook chose in place of the shipped fillings, by name, in the order of the slots. */
export const chosenOptions = (classic: Classic, lang: Lang): string[] =>
  fillingChoices(classic, lang).flatMap((choice) => {
    const shipped = classic.slots[choice.slotIndex]?.ref?.id;
    if (choice.current === shipped) return [];
    return choice.options.filter((o) => o.id === choice.current).map((o) => o.name);
  });

/** The name offered: the dish's own, with the chosen options behind it. */
export const variationName = (classic: Classic, lang: Lang): string => {
  const dish = pickText(classic.name, lang);
  const options = chosenOptions(classic, lang).join(', ');
  return (options === '' ? dish : strings.classics.variation.name(dish, options)).slice(
    0,
    NAME_MAX,
  );
};

/** The own dishes based on the shipped one, in the order given (`listDishes()`: one per family). */
export const variationsOn = (dishes: readonly DishRecord[], shippedId: string): DishRecord[] =>
  dishes.filter((d) => d.basedOn === shippedId);

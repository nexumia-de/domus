// The dish of a page as the offer reads it, whatever its origin: a shipped dish with the filling
// chosen, or an own dish with the fillings swapped for now, both at the portions shown.
import type { Classic, MakeableDish } from '@culina/engine';
import { asChosen, choiceKey } from '../../classics/choices';
import type { DishRecord, Notebook } from '../../records';
import { ownDishLines } from '../../shared-list/own-dish';
import {
  classicLack,
  ownDishKey,
  ownLack,
  shippedDishKey,
  type DishLack,
  type KitchenInput,
} from '../../shared-list/report';

export interface OfferedDish {
  /** The dish of the page: what the hand-over's session belongs to. */
  id: string;
  /** The key in the list's origin. */
  key: string;
  /** What the dish lacks in a kitchen; undefined when it cannot be judged. */
  lack: (kitchen: KitchenInput) => DishLack | undefined;
}

export const offeredClassic = (classic: Classic, portions: number): OfferedDish => ({
  id: classic.id,
  key: shippedDishKey(classic.id, choiceKey(classic.id)),
  lack: (kitchen) => classicLack({ ...kitchen, classic: asChosen(classic), portions }),
});

/**
 * @param stored - The dish as stored.
 * @param shown - The same dish with the fillings swapped for now.
 * @param ready - Whether a made batch of a component is in stock.
 */
export const offeredOwn = (
  nb: Notebook,
  stored: DishRecord,
  shown: DishRecord,
  portions: number,
  ready: (componentId: string) => boolean,
): OfferedDish => {
  const swapped = shown.slots
    .flatMap((s, i) => (s.ref.id === stored.slots[i]?.ref.id ? [] : [`${i}=${s.ref.id}`]))
    .join(' ');
  let dish: MakeableDish | undefined;
  return {
    id: stored.id,
    key: ownDishKey(stored.version.family, swapped),
    lack: (kitchen) =>
      ownLack({ ...kitchen, dish: (dish ??= ownDishLines(nb, shown, portions, ready)) }),
  };
};

// "Next time, change one thing" after a verdict "Good": the one change worth trying, from what
// the dish is: a frame (change a filling), a dish with a swappable slot (swap one ingredient), or
// the closest other dish (the likeness of "Dishes like this"). Nothing when none of these holds.
// Pure: the entries come in.
import { dishesLike, type LikeEntry } from '../browse/alike';
import type { DishEntry } from '../browse/entry';

export type NextTime =
  { kind: 'frame' } | { kind: 'swap' } | { kind: 'like'; entry: DishEntry; shared: string[] };

/**
 * @param dish - The dish as shown (what "Dishes like this" compares).
 * @param frame - True: the dish is a frame.
 * @param swappable - True: it has a slot a cook may swap.
 * @param entries - Every dish as the lists show them.
 */
export const nextTime = (
  dish: LikeEntry,
  frame: boolean,
  swappable: boolean,
  entries: readonly DishEntry[],
): NextTime | undefined => {
  if (frame) return { kind: 'frame' };
  if (swappable) return { kind: 'swap' };
  const first = dishesLike(dish, entries)[0];
  return first === undefined
    ? undefined
    : { kind: 'like', entry: first.entry, shared: first.shared };
};

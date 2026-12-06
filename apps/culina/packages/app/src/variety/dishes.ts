// The dishes the variety view reads (docs/behaviour.md#variety): every dish the one dish filter
// keeps, with the day it was cooked, its cuisine, the frame it is or was kept from and the
// techniques its steps name. Pure: no DOM, no store; the techniques come from
// `practisingDishes` (src/techniques/dishes.ts).
import type { VarietyDish } from '@culina/engine';
import { matchesFilter, type DishFilter } from '../browse/filter';
import type { PractisingDish } from '../techniques/practising';

/**
 * @param dishes - Every dish with the techniques of its steps (`practisingDishes()`).
 * @param days - The kept day per entry key (`cookedDaysByKey`).
 * @param filter - The one dish filter.
 * @param staples - For "Without shopping": the keys of the entries the staples alone allow.
 */
export const varietyDishes = (
  dishes: readonly PractisingDish[],
  days: ReadonlyMap<string, string>,
  filter: DishFilter,
  staples?: ReadonlySet<string>,
): VarietyDish[] =>
  dishes
    .filter(({ entry }) => matchesFilter(entry, filter, staples))
    .map(({ entry, techniques }) => ({
      day: days.get(entry.key),
      cuisine: entry.cuisine,
      // A frame is its own frame; a copy kept from one is that frame's.
      frame: entry.frame === true ? (entry.copyOf ?? entry.id) : undefined,
      techniques: [...techniques],
    }));

// Which dishes practise a technique: the techniques named by the steps of every dish, own and
// shipped, frames included, then the dishes that pass the one dish filter. Derived each time,
// nothing is stored (docs/behaviour.md#technique-pages). Pure: no DOM, no store.
import type { DishEntry } from '../browse/entry';
import { matchesFilter, type DishFilter } from '../browse/filter';

/** A dish and the ids of the techniques its steps name, all parts together. */
export interface PractisingDish {
  entry: DishEntry;
  techniques: ReadonlySet<string>;
}

/** The step of a dish as far as this reads it. */
export interface TechniqueStep {
  technique?: string | undefined;
}

/** The ids of the techniques some steps name, each once. */
export const techniquesOfSteps = (steps: readonly TechniqueStep[]): Set<string> =>
  new Set(steps.flatMap((s) => (s.technique === undefined ? [] : [s.technique])));

/**
 * The dishes whose steps name the technique and that the filter keeps, in the order given.
 *
 * @param id - A technique id.
 * @param dishes - Every dish with the techniques of its steps.
 * @param filter - The one dish filter.
 * @param staples - For "Without shopping": the keys of the entries the staples alone allow.
 */
export const dishesPractising = (
  id: string,
  dishes: readonly PractisingDish[],
  filter: DishFilter,
  staples?: ReadonlySet<string>,
): DishEntry[] =>
  dishes
    .filter((d) => d.techniques.has(id) && matchesFilter(d.entry, filter, staples))
    .map((d) => d.entry);

/**
 * How many dishes the filter keeps for each technique, for the technique with at least one dish.
 */
export const practisingCounts = (
  dishes: readonly PractisingDish[],
  filter: DishFilter,
  staples?: ReadonlySet<string>,
): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const dish of dishes) {
    if (!matchesFilter(dish.entry, filter, staples)) continue;
    for (const id of dish.techniques) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
};

// The craving chips of Today: what a cook feels like, as a test over a dish entry. Each reads only
// what the data carries (the time band, the dish characters and the course;
// docs/decisions/useful-first.md). "Without meat and fish" is not here: it is
// the one kept setting of the dish filter. Every row is a judgement of the project. Pure.
import type { DishEntry } from '../browse/entry';

export interface Craving {
  id: string;
  test: (entry: DishEntry) => boolean;
}

const has = (entry: DishEntry, ...ids: string[]): boolean =>
  ids.some((id) => entry.characters.includes(id));

export const CRAVINGS: readonly Craving[] = [
  { id: 'quick', test: (e) => e.time === 'quick' },
  { id: 'cosy', test: (e) => has(e, 'creamy', 'rich', 'braised') },
  { id: 'fresh', test: (e) => has(e, 'light', 'lemony', 'uncooked') },
  { id: 'crisp', test: (e) => has(e, 'crisp', 'fried') },
  { id: 'spicy', test: (e) => has(e, 'spicy') },
  { id: 'oven', test: (e) => has(e, 'baked') },
  { id: 'soup', test: (e) => e.course === 'soup' },
  { id: 'sweet', test: (e) => e.course === 'dessert' || e.course === 'baking' || has(e, 'sweet') },
];

const byId = new Map(CRAVINGS.map((c) => [c.id, c]));

/** How many of the cravings the entry fits (unknown ids count for nothing). */
export const cravingsMet = (entry: DishEntry, ids: readonly string[]): number =>
  ids.filter((id) => byId.get(id)?.test(entry) === true).length;

/** The ids of the cravings at least one of the entries fits, in the order of `CRAVINGS`. */
export const cravingsOffered = (entries: readonly DishEntry[]): string[] =>
  CRAVINGS.filter((c) => entries.some(c.test)).map((c) => c.id);

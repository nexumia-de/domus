// The day a dish was cooked: the calendar day an own or a shipped dish was last cooked, one stored personal
// record per dish (docs/data-model.md, Day a dish was cooked). No time, no history of dates
// and no count: the notebook keeps the date a dish was cooked and no more (AGENTS.md, no food
// diary). The engine has no clock: the date comes in from the host.

import type { FavouriteOrigin as DishOrigin } from '../favourites/favourites';

/** The stored record: `id` is `cooked-`, the origin and the id of the dish. */
export interface CookedRecord {
  id: string;
  /** Where the dish lives: the user's notebook, or the collection the app ships. */
  origin: DishOrigin;
  /** A shipped dish's id, or the family id of an own dish (the id of its first version). */
  dish: string;
  /** `YYYY-MM-DD`. */
  date: string;
}

/**
 * The record id of a dish's day.
 *
 * @param origin - `own` for a dish of the notebook, `shipped` for a dish the app ships.
 * @param dish - The id of a shipped dish, or the family id of an own dish.
 * @returns `cooked-<origin>-<dish>`: one record per dish, so cooking it again writes the same row,
 *   and two devices that cook the same dish merge by `updatedAt`. The origin is in the id because
 *   the ids of the two origins are not disjoint (as for the favourites).
 */
export const cookedId = (origin: DishOrigin, dish: string): string => `cooked-${origin}-${dish}`;

/**
 * The record to write when a dish was cooked on a day.
 *
 * @param origin - `own` or `shipped`.
 * @param dish - The id of a shipped dish, or the family id of an own dish.
 * @param date - The calendar day, `YYYY-MM-DD`, from the host's clock.
 * @returns The record, valid against `cooked.schema.json`.
 */
export const cookedRecord = (origin: DishOrigin, dish: string, date: string): CookedRecord => ({
  id: cookedId(origin, dish),
  origin,
  dish,
  date,
});

/**
 * Which dishes have a day, and which. A record whose id is not the id of its origin and dish is
 * ignored, so a stray record cannot date a dish.
 *
 * @param records - The live records.
 * @returns Per origin: the id of the dish (the family id of an own dish) to `YYYY-MM-DD`.
 */
export function cookedDishes(
  records: readonly CookedRecord[],
): Record<DishOrigin, Map<string, string>> {
  const days: Record<DishOrigin, Map<string, string>> = { own: new Map(), shipped: new Map() };
  for (const r of records) {
    if (r.id === cookedId(r.origin, r.dish)) days[r.origin].set(r.dish, r.date);
  }
  return days;
}

/**
 * The export migration 5 to 6 for one record: a day of the older shape (`cooked-<family>`, no
 * origin) was only ever kept for an own dish.
 *
 * @param record - A cooked record of either shape.
 */
export const cookedRecordOfVersion6 = (record: Record<string, unknown>): Record<string, unknown> =>
  'origin' in record || typeof record.dish !== 'string'
    ? record
    : { ...record, id: cookedId('own', record.dish), origin: 'own' };

/**
 * True when `YYYY-MM-DD` names a day the calendar has: the schema's pattern lets `2026-02-30`
 * through, and a day of cooking that never was is refused on import.
 *
 * @param date - A string of the schema's date pattern.
 */
export function isCalendarDay(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (match === null) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  // Arithmetic, not a Date: the engine has no clock. The Gregorian leap year rule.
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  return days !== undefined && d >= 1 && d <= days;
}

/**
 * The order "Not cooked for long": a dish with a date stands before one without, the earlier date
 * first. Two dishes without a date, or with the same date, compare equal, so the caller breaks the
 * tie (by name). A dish never cooked (as far as the notebook knows) has no date: it says nothing
 * about how long ago it was cooked, so it is not placed above the dishes that were.
 *
 * @param a - The date of the first dish, or undefined.
 * @param b - The date of the second dish, or undefined.
 * @returns Negative, zero or positive, as `Array.prototype.sort` wants.
 */
export function byNotCookedForLong(a: string | undefined, b: string | undefined): number {
  if (a === b) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return a < b ? -1 : 1;
}

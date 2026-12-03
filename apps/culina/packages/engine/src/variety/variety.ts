// Variety, derived from the days dishes were cooked (docs/behaviour.md#variety): what the cooked
// dishes of the last twelve months cover by cuisine, frame and technique, and what was cooked
// before but not in the last three months. Derived each time, nothing is stored; no streak, no
// score, no goal. The engine has no clock: `today` comes in from the host. A dish has one day (the
// latest, see cooked.ts), so a dish cooked twice counts once: the honest limit of "no food diary".
import { isCalendarDay } from '../cooked/cooked';

/** The window of "this year": the last twelve months. */
export const VARIETY_YEAR_MONTHS = 12;
/** How long without cooking counts as "not for a long time". */
export const VARIETY_LONG_MONTHS = 3;

/** One dish as the view reads it. */
export interface VarietyDish {
  /** The day it was cooked, `YYYY-MM-DD`; a dish without one (or a day the calendar lacks) is left out. */
  day?: string | undefined;
  /** The cuisine (a country code), if the dish states one. */
  cuisine?: string | undefined;
  /** The frame it is or was kept from, if it is one. */
  frame?: string | undefined;
  /** The ids of the techniques its steps name, each once. */
  techniques: readonly string[];
}

/** What one kind (cuisines, frames, techniques) shows. */
export interface VarietyKind {
  /** Within the last twelve months: how many dishes, most first, then by id. */
  thisYear: { id: string; count: number }[];
  /** Cooked before, last on `last`, which is older than three months; the longest ago first, then by id. */
  notForLong: { id: string; last: string }[];
}

export interface Variety {
  /** False when no dish has a day: the view shows its empty state. */
  cooked: boolean;
  cuisines: VarietyKind;
  frames: VarietyKind;
  techniques: VarietyKind;
}

const pad = (n: number, width: number): string => String(n).padStart(width, '0');

const monthLength = (y: number, m: number): number => {
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ?? 31;
};

/**
 * The same day some months earlier; the day is kept, or the last day of a shorter month (31 May
 * less three months is 28 February, 29 in a leap year).
 *
 * @param day - A calendar day, `YYYY-MM-DD`.
 * @param months - How many months back, at least 0.
 */
export function monthsBefore(day: string, months: number): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  const index = y * 12 + (m - 1) - months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(Math.min(d, monthLength(year, month)), 2)}`;
}

/**
 * What the cooked days say about variety.
 *
 * @param dishes - Every dish the view reads (the host applies the one dish filter first).
 * @param today - The calendar day, `YYYY-MM-DD`, from the host's clock.
 * @returns Per kind, the dishes of the last twelve months counted (a day after `today` counts as
 *   this year) and the values last cooked more than three months ago, however long ago.
 */
export function varietyOf(dishes: readonly VarietyDish[], today: string): Variety {
  const since = monthsBefore(today, VARIETY_YEAR_MONTHS);
  const before = monthsBefore(today, VARIETY_LONG_MONTHS);
  const cooked = dishes.filter(
    (d): d is VarietyDish & { day: string } => d.day !== undefined && isCalendarDay(d.day),
  );
  const kind = (valuesOf: (dish: VarietyDish) => readonly string[]): VarietyKind => {
    const counts = new Map<string, number>();
    const last = new Map<string, string>();
    for (const dish of cooked) {
      for (const id of new Set(valuesOf(dish))) {
        if (dish.day > since) counts.set(id, (counts.get(id) ?? 0) + 1);
        const seen = last.get(id);
        if (seen === undefined || dish.day > seen) last.set(id, dish.day);
      }
    }
    return {
      thisYear: [...counts]
        .map(([id, count]) => ({ id, count }))
        .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1)),
      notForLong: [...last]
        .filter(([, day]) => day < before)
        .map(([id, day]) => ({ id, last: day }))
        .sort((a, b) => (a.last === b.last ? (a.id < b.id ? -1 : 1) : a.last < b.last ? -1 : 1)),
    };
  };
  return {
    cooked: cooked.length > 0,
    cuisines: kind((d) => (d.cuisine === undefined ? [] : [d.cuisine])),
    frames: kind((d) => (d.frame === undefined ? [] : [d.frame])),
    techniques: kind((d) => d.techniques),
  };
}

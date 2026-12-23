// The types and helpers of today's ideas (docs/behaviour.md, Today's ideas); the walk over every
// dish is ./walk.ts. An idea carries the reason it is offered: proven (a favourite or a dish that
// went well, not cooked for long; else an own dish not cooked for long), new but close (never
// cooked, like a dish cooked or a favourite: `likeness`), in season, quick, well known, new, or
// cooked before.
// Pure: the entries, the days, the verdicts, the filter and the season answer come in; no clock
// and no `Math.random`.
import type { Verdict } from '@culina/engine';
import type { DishEntry } from '../browse/entry';
import type { DishFilter } from '../browse/filter';
import type { Filling } from './fillings';

/** A dish counts as "not cooked for long" from this many days after the day it was cooked. */
export const LONG_AGO_DAYS = 28;

export type ProvenWhy = 'favourite' | 'good' | 'own';

/** Another filling of a frame: what to choose on its page, and the name of what is new in it. */
export interface OptionToTry {
  filling: Filling;
  name: string;
}

export type Idea =
  | { kind: 'proven'; entry: DishEntry; why: ProvenWhy; daysAgo: number }
  | {
      kind: 'close';
      entry: DishEntry;
      like: DishEntry;
      shared: string[];
      /** A frame offered with another filling than the variation `like` that went well. */
      option?: OptionToTry;
    }
  | { kind: 'season'; entry: DishEntry; names: string[] }
  | { kind: 'quick'; entry: DishEntry }
  | { kind: 'known'; entry: DishEntry }
  | { kind: 'new'; entry: DishEntry }
  | { kind: 'again'; entry: DishEntry; daysAgo: number };

export interface IdeasInput {
  /** Every dish as the lists show them (own and shipped). */
  entries: readonly DishEntry[];
  /** The one dish filter: it narrows what is offered, not what the cook knows. */
  filter: DishFilter;
  /** For "Without shopping" of the filter: the keys the staples alone allow. */
  noShopping?: ReadonlySet<string>;
  /** The calendar day, `YYYY-MM-DD`: the seed and the base of "cooked 5 weeks ago". */
  today: string;
  /** The day each dish was last cooked, by entry key. */
  cooked: ReadonlyMap<string, string>;
  /** The verdict on each dish, by entry key. */
  verdicts: ReadonlyMap<string, Verdict>;
  /** Cravings the cook tapped (ids of `CRAVINGS`); all must hold, else the nearest ideas come. */
  cravings?: readonly string[];
  /** The names of the produce of a dish in season today; none: the dish has none. */
  inSeason: (entry: DishEntry) => readonly string[];
  /**
   * For a frame with a variation that went well: that variation and an option not cooked yet
   * (./variation-option.ts); undefined when there is none.
   */
  optionOf?: (entry: DishEntry) => { like: DishEntry; option: OptionToTry } | undefined;
}

/** Whether the calendar day is one from Monday to Friday. */
export const isWeekday = (day: string): boolean => {
  const n = new Date(`${day}T00:00:00Z`).getUTCDay();
  return n >= 1 && n <= 5;
};

/** The seed's number from 0 to 1 for a text (FNV-1a over the text, then one mix). */
export const unit = (seed: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
};

/**
 * The dish a shipped dish and its copies in the notebook share, else the entry's own key: one dish
 * under two keys is cooked, judged and offered once. A variation the cook saved is a dish of its
 * own: "Not for me" on the rice bowl with salmon says nothing about the bowl with tofu.
 */
export const dishOf = (e: DishEntry): string =>
  e.copyOf !== undefined && e.basedOn === undefined ? `shipped:${e.copyOf}` : e.key;

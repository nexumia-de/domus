// Today's ideas (docs/behaviour.md, Today's ideas): up to three dishes on Cook with no input, each
// with the reason it is offered: a proven one (a favourite or a dish that went well, not cooked for
// long; else an own dish not cooked for long), a new one that is close to what the cook knows (never
// cooked, like a dish cooked or a favourite: `likeness`), and one in season. Nothing draws on the
// stock. The choice is seeded by the day and the round ("Other ideas" is the next round), so the
// same day gives the same ideas; every round avoids the dishes of the one before. Pure: the
// entries, the days, the verdicts, the filter and the season answer come in; no clock and no
// `Math.random`.
import { daysBetween } from '@culina/engine';
import type { Verdict } from '@culina/engine';
import { likeness } from '../browse/alike';
import type { DishEntry } from '../browse/entry';
import { matchesFilter } from '../browse/filter';
import type { DishFilter } from '../browse/filter';
import { pickOne } from './pick';

/** A dish counts as "not cooked for long" from this many days after the day it was cooked. */
export const LONG_AGO_DAYS = 28;

export type ProvenWhy = 'favourite' | 'good' | 'own';

export type Idea =
  | { kind: 'proven'; entry: DishEntry; why: ProvenWhy; daysAgo: number }
  | { kind: 'close'; entry: DishEntry; like: DishEntry; shared: string[] }
  | { kind: 'season'; entry: DishEntry; names: string[] };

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
  /** The names of the produce of a dish in season today; none: the dish has none. */
  inSeason: (entry: DishEntry) => readonly string[];
}

/** The seed's number from 0 to 1 for a text (FNV-1a over the text, then one mix). */
const unit = (seed: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
};

/**
 * The dish a shipped dish and its copies in the notebook share, else the entry's own key: one dish
 * under two keys is cooked, judged and offered once.
 */
const dishOf = (e: DishEntry): string => (e.copyOf !== undefined ? `shipped:${e.copyOf}` : e.key);

/** The ideas of one round, none where there is nothing to draw from. */
const draw = (input: IdeasInput, round: number, avoid: ReadonlySet<string>): Idea[] => {
  const { entries, filter, today, cooked, verdicts } = input;
  // What is known of a dish is known of every key it has (a shipped dish and its copy); a "Not for
  // me" on either key wins over another verdict on the other.
  const day = new Map<string, string>();
  const verdict = new Map<string, Verdict>();
  for (const e of entries) {
    const d = cooked.get(e.key);
    const group = dishOf(e);
    if (d !== undefined && (day.get(group) ?? '') < d) day.set(group, d);
    const v = verdicts.get(e.key);
    if (v !== undefined && verdict.get(group) !== 'not-for-me') verdict.set(group, v);
  }
  const notForMe = (e: DishEntry): boolean => verdict.get(dishOf(e)) === 'not-for-me';
  const dayOf = (e: DishEntry): string | undefined => day.get(dishOf(e));
  const taken = new Set<string>();
  const pick = (kind: string, pool: readonly DishEntry[]): DishEntry | undefined => {
    const open = pool.filter((e) => !taken.has(dishOf(e)));
    const fresh = open.filter((e) => !avoid.has(dishOf(e)));
    const chosen = pickOne(fresh.length > 0 ? fresh : open, unit(`${today}|${round}|${kind}`));
    if (chosen !== undefined) taken.add(dishOf(chosen));
    return chosen;
  };
  const pool = entries.filter((e) => matchesFilter(e, filter, input.noShopping) && !notForMe(e));
  const out: Idea[] = [];

  // Proven: a favourite or a dish that went well, else an own dish, cooked at least this long ago.
  const ago = (e: DishEntry): number | undefined => {
    const d = dayOf(e);
    const n = d === undefined ? undefined : daysBetween(d, today);
    return n !== undefined && n >= LONG_AGO_DAYS ? n : undefined;
  };
  const liked = (e: DishEntry): boolean =>
    e.favourite === true || verdict.get(dishOf(e)) === 'good';
  const proven =
    pick(
      'proven',
      pool.filter((e) => liked(e) && ago(e) !== undefined),
    ) ??
    pick(
      'proven',
      pool.filter((e) => e.origin === 'own' && ago(e) !== undefined),
    );
  if (proven !== undefined) {
    const why: ProvenWhy = proven.favourite === true ? 'favourite' : liked(proven) ? 'good' : 'own';
    out.push({ kind: 'proven', entry: proven, why, daysAgo: ago(proven) ?? 0 });
  }

  // New, but close: never cooked, like a dish the cook cooked or marked as a favourite.
  const known = entries.filter(
    (e) => (dayOf(e) !== undefined || e.favourite === true) && !notForMe(e),
  );
  const close: { entry: DishEntry; like: DishEntry; shared: string[] }[] = [];
  for (const entry of pool) {
    if (dayOf(entry) !== undefined || taken.has(dishOf(entry))) continue;
    let best: { like: DishEntry; shared: string[]; score: number } | undefined;
    for (const like of known) {
      const alike = likeness(like, entry);
      if (alike === undefined) continue;
      if (
        best === undefined ||
        alike.score > best.score ||
        (alike.score === best.score && alike.shared.length > best.shared.length)
      )
        best = { like, shared: alike.shared, score: alike.score };
    }
    if (best !== undefined) close.push({ entry, like: best.like, shared: best.shared });
  }
  const near = pick(
    'close',
    close.map((c) => c.entry),
  );
  if (near !== undefined) {
    const found = close.find((c) => c.entry === near);
    if (found !== undefined) out.push({ kind: 'close', ...found });
  }

  // In season: a dish with produce harvested this month.
  const seasonal = pick(
    'season',
    pool.filter((e) => input.inSeason(e).length > 0),
  );
  if (seasonal !== undefined)
    out.push({ kind: 'season', entry: seasonal, names: [...input.inSeason(seasonal)] });
  return out;
};

/**
 * The ideas of a day.
 *
 * @param input - What the ideas are drawn from.
 * @param round - 0 when the app opens; "Other ideas" asks for the next one, which leaves out the
 *   dishes of the round before where there are others.
 */
export const todaysIdeas = (input: IdeasInput, round = 0): Idea[] => {
  const before = round > 0 ? todaysIdeas(input, round - 1) : [];
  return draw(input, round, new Set(before.map((i) => dishOf(i.entry))));
};

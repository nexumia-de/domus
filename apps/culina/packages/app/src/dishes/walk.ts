// The walk over the dishes that can be an idea (./idea-dishes.ts; docs/behaviour.md, Today's
// ideas): one deterministic order that never runs out. The reasons that say why this dish today
// take turns: proven, new but close, in season, well known, quick; then new, then cooked before.
// Without history the first three are so one in season, one well known and one quick. The first of
// all is a main course unless a chip or the filter asks for another course. From Monday to Friday the long dishes come after all others. Inside a reason the order is seeded by the day
// and a cycle counter and spread over the cuisines; ./spread.ts keeps the three on the screen
// different. Dishes marked "Not for me" are never in it; the dish filter ("Without meat and fish")
// and the tapped cravings narrow it; when the cravings fit no dish the order is of the nearest (a
// dish that fits one of them, the most first), flagged. The walk wraps to the next cycle (another
// seed) only after every dish was shown. Pure: no clock, no `Math.random`; the day comes in as
// `today`.
import { daysBetween } from '@culina/engine';
import type { Verdict } from '@culina/engine';
import { likeness } from '../browse/alike';
import type { DishEntry } from '../browse/entry';
import { matchesFilter } from '../browse/filter';
import { coursesAsked, cravingsMet } from './cravings';
import { canBeIdea, isLightSoup, isWellKnown } from './idea-dishes';
import { dishOf, isWeekday, LONG_AGO_DAYS, unit } from './ideas';
import type { Idea, IdeasInput } from './ideas';
import { spread } from './spread';

export interface Walked {
  /** `count` ideas from position `from` on, wrapping into the next cycle. Empty: no dish. */
  ideas: Idea[];
  /** How many dishes one cycle holds. */
  total: number;
  /** True: no dish fits every craving, these are the nearest. */
  nearest: boolean;
}

/** The ideas of one cycle in order, and whether they are the nearest to the cravings. */
const order = (input: IdeasInput, cycle: number): { list: Idea[]; nearest: boolean } => {
  const { entries, filter, today, cooked, verdicts } = input;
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
  const ago = (e: DishEntry): number | undefined => {
    const d = dayOf(e);
    return d === undefined ? undefined : daysBetween(d, today);
  };
  const liked = (e: DishEntry): boolean =>
    e.favourite === true || verdict.get(dishOf(e)) === 'good';

  const cravings = input.cravings ?? [];
  const asked = new Set([
    ...coursesAsked(cravings),
    ...(filter.course === undefined ? [] : [filter.course]),
  ]);
  // One entry per dish (a shipped dish and its copy are one), the first in the list's order.
  const seen = new Set<string>();
  const eligible = entries.filter((e) => {
    if (!canBeIdea(e, asked) || !matchesFilter(e, filter, input.noShopping)) return false;
    if (notForMe(e) || seen.has(dishOf(e))) return false;
    seen.add(dishOf(e));
    return true;
  });
  let pool = eligible;
  let nearest = false;
  if (cravings.length > 0) {
    const all = eligible.filter((e) => cravingsMet(e, cravings) === cravings.length);
    if (all.length > 0) pool = all;
    else {
      nearest = true;
      const some = eligible.filter((e) => cravingsMet(e, cravings) > 0);
      pool = some.length > 0 ? some : eligible;
    }
  }
  const met = (e: DishEntry): number => cravingsMet(e, cravings);

  const known = entries.filter(
    (e) => (dayOf(e) !== undefined || e.favourite === true) && !notForMe(e),
  );
  const closeOf = (entry: DishEntry): { like: DishEntry; shared: string[] } | undefined => {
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
    return best;
  };

  // Where every idea is quick, "quick" says nothing about this one.
  const allQuick = cravings.includes('quick') || filter.quick === true;
  // The rank of a dish and its idea.
  const ranked: { rank: number; idea: Idea }[] = pool.map((entry) => {
    const n = ago(entry);
    const names = input.inSeason(entry);
    if (n !== undefined && n >= LONG_AGO_DAYS && (liked(entry) || entry.origin === 'own')) {
      const why = entry.favourite === true ? 'favourite' : liked(entry) ? 'good' : 'own';
      return { rank: liked(entry) ? 0 : 1, idea: { kind: 'proven', entry, why, daysAgo: n } };
    }
    const other = input.optionOf?.(entry);
    if (other !== undefined)
      return {
        rank: 2,
        idea: { kind: 'close', entry, like: other.like, shared: [], option: other.option },
      };
    if (n === undefined) {
      const near = closeOf(entry);
      if (near !== undefined) return { rank: 2, idea: { kind: 'close', entry, ...near } };
    }
    if (names.length > 0) return { rank: 3, idea: { kind: 'season', entry, names: [...names] } };
    if (n === undefined) {
      // Asked for a soup, the ones that are a meal come first.
      if (isLightSoup(entry)) return { rank: 7, idea: { kind: 'new', entry } };
      if (entry.time === 'quick' && !allQuick)
        return { rank: 5, idea: { kind: 'quick', entry } };
      if (isWellKnown(entry)) return { rank: 4, idea: { kind: 'known', entry } };
      return { rank: 6, idea: { kind: 'new', entry } };
    }
    return { rank: 7, idea: { kind: 'again', entry, daysAgo: n } };
  });

  // The ideas of one rank: seeded, then spread over the cuisines (round robin).
  const lane = (from: readonly (typeof ranked)[number][], rank: number): Idea[] => {
    const groups = new Map<string, Idea[]>();
    const seeded = from
      .filter((r) => r.rank === rank)
      .map((r) => ({ idea: r.idea, u: unit(`${today}|${cycle}|${r.idea.entry.key}`) }))
      .sort((a, b) => a.u - b.u);
    for (const { idea } of seeded) {
      const cuisine = idea.entry.cuisine ?? '';
      groups.set(cuisine, [...(groups.get(cuisine) ?? []), idea]);
    }
    const lanes = [...groups.values()];
    const out: Idea[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i] as Idea);
    return out;
  };

  // From Monday to Friday the long dishes wait until every other was shown; in each half the
  // dishes that meet the most cravings come first.
  const weekday = isWeekday(today);
  const late = (r: (typeof ranked)[number]): boolean => weekday && r.idea.entry.time === 'long';
  const tops = [...new Set(ranked.map((r) => met(r.idea.entry)))].sort((a, b) => b - a);
  const leads = (e: DishEntry): boolean =>
    asked.size > 0 || e.course === undefined || e.course === 'main';
  const list: Idea[] = [];
  for (const long of [false, true])
    for (const top of tops) {
      const mine = ranked.filter((r) => late(r) === long && met(r.idea.entry) === top);
      const [proven = [], own = [], ...others] = [0, 1, 2, 3, 4, 5].map((rank) => lane(mine, rank));
      // The reasons that say why this dish today take turns; then new, then cooked before.
      const groups = [[[...proven, ...own], ...others], [lane(mine, 6)], [lane(mine, 7)]];
      list.push(...spread(groups, list, input.inSeason, leads));
    }
  return { list, nearest };
};

/**
 * `count` ideas from position `from` on, never one dish twice.
 *
 * @param from - The place in the walk, from 0; a place past the end is in the next cycle, which
 *   the day and the cycle seed again (the cycle is the counter of the seed).
 */
export const walkIdeas = (input: IdeasInput, from: number, count: number): Walked => {
  const first = order(input, 0);
  const total = first.list.length;
  if (total === 0) return { ideas: [], total, nearest: first.nearest };
  const cycles = new Map([[0, first.list]]);
  const at = (i: number): Idea => {
    const cycle = Math.floor(i / total);
    let list = cycles.get(cycle);
    if (list === undefined) {
      list = order(input, cycle).list;
      cycles.set(cycle, list);
    }
    return list[i % total] as Idea;
  };
  // A page that crosses into the next cycle skips a dish it already shows, so the few dishes of a
  // narrow choice never stand twice on one screen.
  const ideas: Idea[] = [];
  const want = Math.min(count, total);
  for (let i = from; ideas.length < want && i < from + count + total; i++) {
    const idea = at(i);
    if (!ideas.some((x) => x.entry.key === idea.entry.key)) ideas.push(idea);
  }
  return { ideas, total, nearest: first.nearest };
};

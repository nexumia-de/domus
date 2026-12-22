// What a pan may still need: for each taste nothing in the pan brings, a few ingredients from a
// short curated list per taste (data of the app, written by an AI model: docs/taste-effects.md). The
// ranking is what a cook would do first: what is in the staples (no shopping), then what cooks
// combine with the pan's ingredients (the caller's table of kitchen affinities), then the order of
// the list. Flavour molecules play no part. Pure: the caller works out staples, pairs and what is
// allowed ("Without meat and fish").
import type { ParentOf } from '../tree/nearest';
import { panEffects, type Effect, type TasteTable } from './taste';

/** The tastes a need speaks of, in the order of the lines; at most `NEED_LINES` are shown. */
export const NEED_EFFECTS = [
  'sour',
  'salty',
  'umami',
  'fresh',
  'fat',
  'sweet',
  'hot',
  'crunchy',
] as const satisfies readonly Effect[];

export type NeedEffect = (typeof NEED_EFFECTS)[number];

/** How many tastes a pan is told about at most, and how many ingredients each names. */
export const NEED_LINES = 4;
export const NEED_OFFERS = 3;

/** One ingredient of a taste's curated list, as the caller knows it for this pan. */
export interface NeedCandidate {
  key: string;
  /** Always in the kitchen (the staples). */
  staple: boolean;
  /** How many of the pan's ingredients cooks combine it with. */
  pairs: number;
}

/** An offer is the candidate it was made from. */
export type NeedOffer = NeedCandidate;

/** A taste nothing in the pan brings and what could bring it, best first. */
export interface TasteNeed {
  effect: NeedEffect;
  /** Empty when the caller's list has nothing allowed that is not in the pan already. */
  offers: NeedOffer[];
}

const chainOf = (id: string, parentOf: ParentOf): string[] => {
  const chain: string[] = [];
  for (let at: string | undefined = id; at !== undefined && !chain.includes(at); at = parentOf(at))
    chain.push(at);
  return chain;
};

/**
 * The needs of a pan, none for an empty pan: the first `NEED_LINES` tastes of `NEED_EFFECTS` that
 * no ingredient brings (`panEffects`; an ingredient the table does not name brings nothing). Each
 * offers up to `NEED_OFFERS` of its list, in the order: staples first, then by pairs (most first),
 * then the order of the list. An ingredient in the pan, above it or below it is left out, and so is
 * one above or below an offer already made.
 */
export function needHints(
  ids: readonly string[],
  lists: Readonly<Record<NeedEffect, readonly NeedCandidate[]>>,
  table: TasteTable,
  parentOf: ParentOf,
  lines: number = NEED_LINES,
  limit: number = NEED_OFFERS,
): TasteNeed[] {
  if (ids.length === 0) return [];
  const { covered } = panEffects(ids, table, parentOf);
  const pan = new Set(ids);
  const abovePan = new Set(ids.flatMap((id) => chainOf(id, parentOf)));
  return NEED_EFFECTS.filter((effect) => covered[effect] === undefined)
    .slice(0, lines)
    .map((effect) => {
      const free = lists[effect]
        .map((c, at) => ({ c, at }))
        .filter(
          ({ c }) => !abovePan.has(c.key) && !chainOf(c.key, parentOf).some((id) => pan.has(id)),
        )
        .sort(
          (a, b) => Number(b.c.staple) - Number(a.c.staple) || b.c.pairs - a.c.pairs || a.at - b.at,
        );
      const offers: NeedOffer[] = [];
      for (const { c } of free) {
        if (offers.length === limit) break;
        const related = chainOf(c.key, parentOf);
        if (offers.some((o) => related.includes(o.key) || chainOf(o.key, parentOf).includes(c.key)))
          continue;
        offers.push({ ...c });
      }
      return { effect, offers };
    });
}

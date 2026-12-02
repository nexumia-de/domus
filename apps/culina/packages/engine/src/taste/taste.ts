// What a pan still needs: a table names, for an ingredient or a group, the taste effects it brings
// (sour, salty, sweet, bitter, umami, hot, fresh, fat) and three of texture and look (crunchy,
// creamy, colour), each `low` or `high` and nothing finer. A pan has no amounts, so only presence
// is read: an effect is covered when any ingredient brings it, at either level. An ingredient
// stands for itself or its nearest ancestor the table names; an entry that brings nothing stops
// the walk. An ingredient the table does not name is unknown, never counted as bringing nothing.
// Hints are for the four effects most savoury dishes want (`HINT_EFFECTS`); each offers a few
// ingredients that bring the effect and are not a poor fit with the pan. The table is data of the
// app (docs/taste-effects.md); nothing here knows a language.
import type { FitBand } from '../pairing/types';

/** The taste effects. `hot` is chili heat; `fresh` is herbs, citrus zest and raw allium. */
export const TASTE_EFFECTS = [
  'sour',
  'salty',
  'sweet',
  'bitter',
  'umami',
  'hot',
  'fresh',
  'fat',
] as const;

/** Texture and look: never the subject of a "tastes flat" hint. */
export const LOOK_EFFECTS = ['crunchy', 'creamy', 'colour'] as const;

export const EFFECTS = [...TASTE_EFFECTS, ...LOOK_EFFECTS] as const;

/** The effects a hint speaks of when none of the pan brings them, in the order of the hints. */
export const HINT_EFFECTS = ['sour', 'salty', 'umami', 'fresh'] as const;

/** How many ingredients a hint offers at most. */
export const HINT_OFFERS = 3;

export type TasteEffect = (typeof TASTE_EFFECTS)[number];
export type LookEffect = (typeof LOOK_EFFECTS)[number];
export type Effect = (typeof EFFECTS)[number];
export type HintEffect = (typeof HINT_EFFECTS)[number];

/** `low`: a little; `high`: clearly. */
export type EffectLevel = 'low' | 'high';

export type EffectLevels = Partial<Record<Effect, EffectLevel>>;

/** One entry of the table; one without effects says that the ingredient brings none of them. */
export interface TasteEntry {
  effects: EffectLevels;
  /** `false` keeps a too broad group or a main item out of what a hint suggests. */
  offer?: false;
}

/** The table by ingredient id. */
export type TasteTable = ReadonlyMap<string, TasteEntry>;

/** The id of the ingredient above an ingredient, undefined at the top. */
export type ParentOf = (id: string) => string | undefined;

/** The ingredient and its ancestors, the ingredient first; a loop of parents ends. */
const chainOf = (id: string, parentOf: ParentOf): string[] => {
  const chain: string[] = [];
  for (let at: string | undefined = id; at !== undefined && !chain.includes(at); at = parentOf(at))
    chain.push(at);
  return chain;
};

/** The nearest of the id and its ancestors that the table names. */
export function tasteKey(id: string, table: TasteTable, parentOf: ParentOf): string | undefined {
  return chainOf(id, parentOf).find((at) => table.has(at));
}

/** What the table says about an ingredient: the entry it stands for and the effects it brings. */
export interface TasteOf {
  /** The id of the table's entry: the ingredient or the nearest ancestor that the table names. */
  entry: string;
  effects: EffectLevels;
}

/**
 * The effects of an ingredient.
 *
 * @returns undefined when the table does not name the ingredient or an ancestor, and when the
 *   entry it stands for brings no effect: the app shows nothing then, never a guess.
 */
export function tasteOf(id: string, table: TasteTable, parentOf: ParentOf): TasteOf | undefined {
  const key = tasteKey(id, table, parentOf);
  const entry = key === undefined ? undefined : table.get(key);
  if (key === undefined || entry === undefined || Object.keys(entry.effects).length === 0)
    return undefined;
  return { entry: key, effects: entry.effects };
}

/** What a pan brings, by presence. */
export interface PanEffects {
  /** Every effect some ingredient brings, with the highest level any brings it at. */
  covered: EffectLevels;
  /** Every effect no ingredient brings, in the order of `EFFECTS`. */
  missing: Effect[];
  /** The ingredients the table does not name, in the order given, each once. */
  unknown: string[];
}

/** Which effects the ingredients of a pan bring and which none of them does. */
export function panEffects(
  ids: readonly string[],
  table: TasteTable,
  parentOf: ParentOf,
): PanEffects {
  const covered: EffectLevels = {};
  const unknown: string[] = [];
  for (const id of new Set(ids)) {
    const key = tasteKey(id, table, parentOf);
    if (key === undefined) {
      unknown.push(id);
      continue;
    }
    for (const [effect, level] of Object.entries((table.get(key) as TasteEntry).effects) as [
      Effect,
      EffectLevel,
    ][]) {
      if (covered[effect] !== 'high') covered[effect] = level;
    }
  }
  return { covered, missing: EFFECTS.filter((effect) => covered[effect] === undefined), unknown };
}

/** An ingredient that may be suggested, with how it fits the pan (`pairingFit`). */
export interface HintCandidate {
  key: string;
  band: FitBand;
}

export interface HintOffer {
  key: string;
  /** The level at which it brings the effect. */
  level: EffectLevel;
  band: FitBand;
}

/** A missing effect and the ingredients that bring it. */
export interface TasteHint {
  effect: HintEffect;
  /** Best first; empty when no candidate brings the effect without a poor fit. */
  offers: HintOffer[];
}

const BAND_RANK: Partial<Record<FitBand, number>> = { strong: 0, some: 1, none: 2 };

/**
 * A hint for every effect of `HINT_EFFECTS` that no ingredient of the pan brings, in that order;
 * none for an empty pan. Each offers up to `limit` candidates that bring the effect: the entry
 * they stand for is not marked `offer: false`, they are not in the pan, above it or below it, and
 * their band is not `little` (a poor fit is never suggested; `none` is no data, not a poor fit,
 * and comes after `strong` and `some`). Ranked by level (`high` first, so that a hint for "sour"
 * names lime before cottage cheese), then by band, then in the order given; a candidate that is
 * above or below one already offered is left out.
 */
export function tasteHints(
  ids: readonly string[],
  candidates: readonly HintCandidate[],
  table: TasteTable,
  parentOf: ParentOf,
  limit: number = HINT_OFFERS,
): TasteHint[] {
  if (ids.length === 0) return [];
  const { covered } = panEffects(ids, table, parentOf);
  // In the pan or above it, and below it; what only shares a group with the pan stays free.
  const pan = new Set(ids);
  const abovePan = new Set(ids.flatMap((id) => chainOf(id, parentOf)));
  const free = candidates.filter(
    (c) =>
      !abovePan.has(c.key) &&
      !chainOf(c.key, parentOf).some((at) => pan.has(at)) &&
      c.band !== 'little',
  );
  return HINT_EFFECTS.filter((effect) => covered[effect] === undefined).map((effect) => {
    const bringing: (HintOffer & { at: number })[] = [];
    free.forEach((c, at) => {
      const key = tasteKey(c.key, table, parentOf);
      const entry = key === undefined ? undefined : table.get(key);
      const level = entry?.effects[effect];
      if (entry === undefined || entry.offer === false || level === undefined) return;
      bringing.push({ key: c.key, level, band: c.band, at });
    });
    bringing.sort(
      (a, b) =>
        (a.level === b.level ? 0 : a.level === 'high' ? -1 : 1) ||
        (BAND_RANK[a.band] as number) - (BAND_RANK[b.band] as number) ||
        a.at - b.at,
    );
    const offers: HintOffer[] = [];
    for (const found of bringing) {
      const offer: HintOffer = { key: found.key, level: found.level, band: found.band };
      if (offers.length === limit) break;
      const related = chainOf(offer.key, parentOf);
      if (
        offers.some((o) => related.includes(o.key) || chainOf(o.key, parentOf).includes(offer.key))
      )
        continue;
      offers.push(offer);
    }
    return { effect, offers };
  });
}

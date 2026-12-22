// What a pan still needs: a table names, for an ingredient or a group, the taste effects it brings
// (sour, salty, sweet, bitter, umami, hot, fresh, fat) and three of texture and look (crunchy,
// creamy, colour), each `low` or `high` and nothing finer. A pan has no amounts, so only presence
// is read: an effect is covered when any ingredient brings it, at either level. An ingredient
// stands for itself or its nearest ancestor the table names; an entry that brings nothing stops
// the walk. An ingredient the table does not name is unknown, never counted as bringing nothing.
// `HINT_EFFECTS` are the four effects most savoury dishes want; what a pan may still need is
// worked out in ./needs.ts from curated lists. The table is data of the
// app (docs/taste-effects.md); nothing here knows a language.
import { nearestKey, type ParentOf } from '../tree/nearest';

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

export type { ParentOf };

/** The nearest of the id and its ancestors that the table names; a loop of parents ends. */
export function tasteKey(id: string, table: TasteTable, parentOf: ParentOf): string | undefined {
  return nearestKey(id, table, parentOf);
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

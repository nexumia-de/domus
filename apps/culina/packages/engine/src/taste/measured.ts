// Measured taste values in the taste table: a trained panel rated how sweet, sour, bitter, savoury
// (umami) and salty a food is on a line scale of 0 to 100 (the Wageningen taste database,
// docs/taste-effects.md#measured-values). Where such a mean exists for an entry of the table, it
// decides that taste's level and the table's own judgement of it no longer counts; every other
// effect of the entry, and whether it may be offered, stays as the table says. Ids the table does
// not name are left out: a measured value replaces a row of the table, it never adds one.
import type { EffectLevel, EffectLevels, TasteEntry, TasteTable } from './taste';

/** The basic tastes the panel rated, by the table's effect names (the panel's "salt" is `salty`). */
export const MEASURED_TASTES = ['sweet', 'sour', 'bitter', 'umami', 'salty'] as const;

export type MeasuredTaste = (typeof MEASURED_TASTES)[number];

/** The panel's means of one food, 0 to 100; a taste without a mean keeps the table's level. */
export type TasteMeans = Partial<Record<MeasuredTaste, number>>;

/**
 * From this mean on a taste is there (`low`): the scale position of the weakest reference solution
 * the panel was trained on (13.3, for example 2 g/l of salt), rounded down to the data's whole
 * numbers.
 */
export const MEASURED_LOW_FROM = 13;

/** From this mean on a taste is clearly there (`high`): the second reference solution (33.3). */
export const MEASURED_HIGH_FROM = 33;

/** The level of a mean: undefined below `MEASURED_LOW_FROM`, a taste the food does not bring. */
export function measuredLevel(mean: number): EffectLevel | undefined {
  if (mean >= MEASURED_HIGH_FROM) return 'high';
  if (mean >= MEASURED_LOW_FROM) return 'low';
  return undefined;
}

/** The table with the measured tastes in place of the judged ones, for the ids it names. */
export function withMeasured(
  table: TasteTable,
  measured: ReadonlyMap<string, TasteMeans>,
): TasteTable {
  const merged = new Map(table);
  for (const [id, means] of measured) {
    const entry = table.get(id);
    if (entry === undefined) continue;
    const isMeasured = (effect: string): boolean =>
      (MEASURED_TASTES as readonly string[]).includes(effect) &&
      means[effect as MeasuredTaste] !== undefined;
    const effects: EffectLevels = Object.fromEntries(
      Object.entries(entry.effects).filter(([effect]) => !isMeasured(effect)),
    );
    for (const taste of MEASURED_TASTES) {
      const mean = means[taste];
      const level = mean === undefined ? undefined : measuredLevel(mean);
      if (level !== undefined) effects[taste] = level;
    }
    const next: TasteEntry = { ...entry, effects };
    merged.set(id, next);
  }
  return merged;
}

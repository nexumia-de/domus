// The taste-effect table (data/taste-effects.json): which taste, texture and look effects an
// ingredient brings to a pan. The project's own judgement, written by an AI model and read once
// more by another agent (docs/taste-effects.md); part of the bundle, nothing is fetched.
import { HINT_EFFECTS } from '@culina/engine';
import type { EffectLevels, TasteTable } from '@culina/engine';
import file from '../../data/taste-effects.json';

/** One entry as the file has it; `why` stands where the ingredient brings no effect. */
export interface TasteRow {
  id: string;
  /** The catalogue's English name, a reading aid of the file. */
  name: string;
  effects?: EffectLevels;
  offer?: false;
  why?: string;
}

export const TASTE_ROWS: readonly TasteRow[] = file.entries as readonly TasteRow[];

/** The shipped table as the engine reads it. */
export const TASTE_EFFECTS_TABLE: TasteTable = new Map(
  TASTE_ROWS.map((row) => [
    row.id,
    { effects: row.effects ?? {}, ...(row.offer === undefined ? {} : { offer: row.offer }) },
  ]),
);

/** The entries a hint may suggest: they bring a hint's effect and are not marked `offer: false`. */
export const HINT_CANDIDATES: readonly string[] = TASTE_ROWS.filter(
  (row) =>
    row.offer !== false && HINT_EFFECTS.some((effect) => row.effects?.[effect] !== undefined),
).map((row) => row.id);

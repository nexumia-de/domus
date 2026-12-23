// The taste-effect table (data/taste-effects.json): which taste, texture and look effects an
// ingredient brings to a pan. The project's own judgement, written by an AI model and read once
// more by another agent (docs/taste-effects.md); part of the bundle, nothing is fetched. For the
// foods of data/taste-measured.json a trained panel's means decide sweet, sour, bitter, savoury
// and salty instead (the Wageningen taste database, CC BY-SA 4.0, a file of its own).
import { withMeasured } from '@culina/engine';
import type { EffectLevels, NeedEffect, TasteMeans, TasteTable } from '@culina/engine';
import file from '../../data/taste-effects.json';
import needsFile from '../../data/taste-needs.json';
import measuredFile from '../../data/taste-measured.json';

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

/** One food of the measured file: the panel's means, 0 to 100, as the dataset names them. */
export interface MeasuredRow {
  id: string;
  name: string;
  /** For a food finer than an entry of the judged table: the entry it stands below. */
  below?: string;
  foodCode: string;
  means: { sweet: number; sour: number; bitter: number; umami: number; salt: number; fat: number };
}

export const MEASURED_ROWS: readonly MeasuredRow[] = measuredFile.entries;

/** The ids whose basic tastes were measured, not judged. */
export const MEASURED_IDS: ReadonlySet<string> = new Set(MEASURED_ROWS.map((row) => row.id));

/** The dataset's `salt` is the table's `salty`; its fat sensation is not read (see the docs). */
const meansOf = ({ means }: MeasuredRow): TasteMeans => ({
  sweet: means.sweet,
  sour: means.sour,
  bitter: means.bitter,
  umami: means.umami,
  salty: means.salt,
});

/** The judged table alone, as the file has it. */
export const JUDGED_TABLE: TasteTable = new Map(
  TASTE_ROWS.map((row) => [
    row.id,
    { effects: row.effects ?? {}, ...(row.offer === undefined ? {} : { offer: row.offer }) },
  ]),
);

/** The shipped table as the engine reads it: judged, with the measured tastes in their place. */
export const TASTE_EFFECTS_TABLE: TasteTable = withMeasured(
  JUDGED_TABLE,
  new Map(MEASURED_ROWS.map((row) => [row.id, meansOf(row)])),
  new Map(MEASURED_ROWS.flatMap((row) => (row.below === undefined ? [] : [[row.id, row.below]]))),
);

/** The curated list per taste of what a pan may still need (data/taste-needs.json). */
export const NEED_LISTS = needsFile.lists as Readonly<Record<NeedEffect, readonly string[]>>;

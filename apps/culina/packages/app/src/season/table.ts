// The season table (data/seasons.json): the months a fresh produce is harvested in Germany and
// central Europe and until when it is sold from store. The project's own judgement, written by an
// AI model (docs/season-table.md); part of the bundle, nothing is fetched.
import type { SeasonTable } from '@culina/engine';
import file from '../../data/seasons.json';

export interface SeasonRow {
  id: string;
  /** The catalogue's English name, a reading aid of the file. */
  name: string;
  months: readonly number[];
  stored?: readonly number[];
}

export const SEASON_ROWS: readonly SeasonRow[] = file.entries;

/** The shipped table as the engine reads it. */
export const SEASONS: SeasonTable = new Map(
  SEASON_ROWS.map((row) => [
    row.id,
    { months: row.months, ...(row.stored === undefined ? {} : { stored: row.stored }) },
  ]),
);

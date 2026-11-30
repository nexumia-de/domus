// What of a dish is in season in a month: the names of the table's entries its lines stand for
// (two tomato lines are "Tomatoes" once), in the order of the lines. An optional line is not
// counted: it is not what the dish is made of. Pure: the month, the table and the names come in.
import { inSeason } from '@culina/engine';
import type { SeasonTable } from '@culina/engine';

export interface SeasonLine {
  /** The catalogue ingredient of the line; absent for a component or a name the catalogue lacks. */
  ingredient?: string;
  optional: boolean;
}

export interface SeasonNames {
  parentOf: (id: string) => string | undefined;
  nameOf: (id: string) => string;
}

/** The month (1 to 12) of a calendar day `YYYY-MM-DD`. */
export const monthOf = (day: string): number => Number(day.slice(5, 7));

/**
 * @param month - 1 to 12, the cook's calendar month.
 * @returns The names of the produce harvested in the month; empty when there is none.
 */
export const seasonNames = (
  lines: readonly SeasonLine[],
  month: number,
  table: SeasonTable,
  names: SeasonNames,
): string[] =>
  inSeason(
    lines.flatMap((l) => (l.ingredient === undefined || l.optional ? [] : [l.ingredient])),
    month,
    table,
    names.parentOf,
  ).map(names.nameOf);

// How the list of "What I have" and "Cooking now" is laid out, for every shell: which rows it shows
// (the search, else one row per family and per flavour entity once ranked, else none) and the sections of a banded list
// (strong fit, good fit, might work, everything else), each showing a few rows and a "More".
// Pure but for the lookups and names it is given.
import type { Lang } from '@culina/engine';
import type { LoadedPairings } from '../pairing/load';
import type { PairingNames } from '../pairing/view';
import type { IngredientRecord } from '../records';
import { onePerEntity, onePerFamily, searchRows, type CookingRow, type Ranking } from './view';

/** The sections of a banded list, in order; `little` and `none` stand together. */
export const SECTIONS = ['strong', 'some', 'maybe', 'rest'] as const;
export type Section = (typeof SECTIONS)[number];

/** The section a band stands in. */
export const sectionOf = (band: CookingRow['band']): Section =>
  band === 'little' || band === 'none' ? 'rest' : band;

/** How many rows a section shows at first, and adds with each "More". */
export const SECTION_ROWS = 8;
export const SECTION_MORE = 40;

/** The rows of a banded list by section, in `SECTIONS` order, none empty, each in the order given. */
export const sectionsOf = (
  rows: readonly CookingRow[],
): { section: Section; rows: CookingRow[] }[] =>
  SECTIONS.flatMap((section) => {
    const own = rows.filter((row) => sectionOf(row.band) === section);
    return own.length === 0 ? [] : [{ section, rows: own }];
  });

export interface ListedRows {
  rows: CookingRow[];
  /** Ranked and not searched: foods of one family or one flavour entity are listed once. */
  grouped: boolean;
}

/**
 * The rows the list shows: with a search those whose ingredient has a matching name, the food
 * itself first (`searchRows`); ranked, one per family (`onePerFamily`) and one per flavour entity
 * (`onePerEntity`); else none: the catalogue by name begins with Abiyuch and answers no question
 * (issue 228).
 */
export const listedRows = (
  ranking: Ranking,
  query: string,
  context: {
    recordOf: (id: string) => IngredientRecord | undefined;
    loaded: LoadedPairings | undefined;
    parentOf: PairingNames['parentOf'];
    /** The cook's own ingredients (not in the catalogue): each is listed. */
    isOwn: (id: string) => boolean;
    lang: Lang;
  },
): ListedRows => {
  const searching = query.trim() !== '';
  const rows = searching
    ? searchRows(ranking.rows, context.recordOf, query, context.lang)
    : ranking.known
      ? onePerEntity(
          onePerFamily(ranking.rows, context.parentOf),
          context.loaded,
          context.parentOf,
          context.isOwn,
        )
      : [];
  return { rows, grouped: !searching && ranking.known && rows.length < ranking.rows.length };
};

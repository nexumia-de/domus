// How "What fits" of "What I have" and "Cooking now" is grouped, for every shell (issue 210): by the
// role a cook looks for (another vegetable, a protein, a spice …; src/pairing/roles.ts), each group
// in band order, with what fits little or has no data in one last group; or, with the switch "all
// in one list", by fit band across the roles (`sectionsOf`). Pure but for the lookup and the texts
// it is given.
import { OFFER_ROLES, groupByRole, offerRoleOf, type OfferRole } from '../pairing/roles';
import type { IngredientRecord } from '../records';
import type { Strings } from '../strings';
import { SECTIONS, SECTION_ROWS, sectionOf, sectionsOf, type Section } from './sections';
import type { CookingRow } from './view';

/** A part of the list with a heading of its own: a role, or a fit band; `rest` closes both lists. */
export type ListPart = OfferRole | Section;

/** How many rows a role shows at first: six roles stand under each other. */
export const ROLE_ROWS = 4;

/** How many rows each part shows on opening. */
export const freshCounts = (): Record<ListPart, number> =>
  Object.fromEntries([
    ...OFFER_ROLES.map((role) => [role, ROLE_ROWS]),
    ...SECTIONS.map((section) => [section, SECTION_ROWS]),
  ]) as Record<ListPart, number>;

/** The parts closed on opening: what fits little is there for who looks for it. */
export const freshClosed = (): ReadonlySet<ListPart> => new Set<ListPart>(['rest']);

/** The ranked rows in their parts, none empty, each in the order given. */
export const partsOf = (
  rows: readonly CookingRow[],
  oneList: boolean,
  lookup: (id: string) => IngredientRecord | undefined,
): { part: ListPart; rows: CookingRow[] }[] => {
  const bands = sectionsOf(rows).map(({ section, rows: own }) => ({ part: section, rows: own }));
  if (oneList) return bands;
  const fits = rows.filter((row) => sectionOf(row.band) !== 'rest');
  return [
    ...groupByRole(fits, (row) => offerRoleOf(row.ingredient, lookup)).map(
      ({ role, rows: own }) => ({ part: role, rows: own }),
    ),
    ...bands.filter(({ part }) => part === 'rest'),
  ];
};

const isSection = (part: ListPart): part is Section => SECTIONS.some((s) => s === part);

/** The heading of a part. "Something else" is a role, so the last group by role says what it is. */
export const partHeading = (
  part: ListPart,
  oneList: boolean,
  t: Pick<Strings, 'cooking' | 'pairing'>,
): string => {
  if (!isSection(part)) return t.pairing.roleHeading[part];
  return part === 'rest' && !oneList ? t.cooking.restHeading : t.cooking.sections[part];
};

/** The fit of a row in words, where no heading says it; nothing for little fit and no data. */
export const fitWord = (row: CookingRow, t: Strings['cooking']): string | undefined =>
  sectionOf(row.band) === 'rest' ? undefined : t.bands[row.band];

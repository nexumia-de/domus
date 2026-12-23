// The foods offered before anything is ticked in "What I have" (issue 228): what a home kitchen
// most often has fresh and wants to use up. The project's own choice, not taken from a source; no
// staple among them (rice, pasta and onions are taken to be there, and the search finds them). A
// test checks that each exists and that a shipped dish uses it. Pure.
import type { Lang } from '@culina/engine';
import type { IngredientRecord } from '../records';
import { displayName } from '../shared/names';

interface Starter {
  /** Catalogue id: the group where there is one, so that it counts for each of its kinds. */
  id: string;
  /** A shorter name for the button, where the catalogue's says more than a cook asks. */
  label?: Readonly<Record<Lang, string>>;
}

export const STARTERS: readonly Starter[] = [
  { id: 'fdc-group-chicken' },
  { id: 'fdc-174036', label: { en: 'Minced beef', de: 'Rinderhack' } },
  { id: 'fdc-group-fish' },
  { id: 'fdc-group-egg-whole' },
  { id: 'fdc-170028' }, // potatoes
  { id: 'fdc-170393' }, // carrots
  { id: 'fdc-group-tomatoes' },
  { id: 'fdc-group-peppers-sweet', label: { en: 'Bell peppers', de: 'Paprika' } },
  { id: 'fdc-169291' }, // zucchini
  { id: 'fdc-170379' }, // broccoli
  { id: 'fdc-169986' }, // cauliflower
  { id: 'fdc-group-mushrooms' },
  { id: 'fdc-168462' }, // spinach
  { id: 'fdc-169246' }, // leeks
  { id: 'fdc-169975' }, // cabbage
  { id: 'fdc-group-cheese' },
];

export interface StarterChoice {
  id: string;
  name: string;
}

/** The starters among the offered ingredients (the filter "Without meat and fish" holds) that are not ticked. */
export const startersOf = (
  offered: readonly IngredientRecord[],
  ticked: readonly string[],
  lang: Lang,
): StarterChoice[] => {
  const byId = new Map(offered.map((record) => [record.id, record]));
  return STARTERS.flatMap(({ id, label }) => {
    const record = byId.get(id);
    return record === undefined || ticked.includes(id)
      ? []
      : [{ id, name: label?.[lang] ?? displayName(record, lang) }];
  });
};

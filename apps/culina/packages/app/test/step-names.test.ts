// The steps of the shipped dishes call a food what the ingredient list calls it (issue 258: the list
// said "Eggplant", the steps "aubergine"). On the real recipes and catalogue. What this does not
// prove: a second name the table (step-names.mjs) does not know passes, and so does one in a step
// that does not say which line it uses; the kind of a food ("spaghetti" for "Dried pasta") and the
// general word ("Huhn" for "Hähnchen mit Haut") are let through on purpose.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Classic, Lang } from '@culina/engine';
import { CLASSICS, FRAMES, PACK, classicById } from '../src/classics';
import type { IngredientRecord } from '../src/records';
import { displayName } from '../src/shared/names';
import { SECOND_NAMES, stepNameProblems } from '../step-names.mjs';
import { must } from './must';

const catalogue = (
  JSON.parse(
    readFileSync(new URL('../data/ingredient-catalogue.json', import.meta.url), 'utf8'),
  ) as { ingredients: IngredientRecord[] }
).ingredients;
const byId = new Map(catalogue.map((r) => [r.id, r]));
const nameOf = (id: string, lang: Lang): string | undefined => {
  const entry = byId.get(id);
  return entry === undefined ? undefined : displayName(entry, lang);
};
const SHIPPED: readonly Classic[] = [...CLASSICS, ...FRAMES, ...PACK];

describe('one food, one name', () => {
  test('no step of a recipe, frame or pack dish has a second name for a food it uses', () => {
    expect(
      SHIPPED.flatMap((dish) => stepNameProblems(dish, nameOf).map((p) => `${dish.id}: ${p}`)),
    ).toEqual([]);
  });

  test.each(['ratatouille', 'kaeng-phet-kai'])('%s says eggplant, as its list does', (id) => {
    const steps = must(classicById(id))
      .components?.flatMap((c) => c.steps ?? [])
      .map((s) => s.text.en)
      .join(' ');
    expect(steps).toContain('eggplant');
    expect(steps).not.toMatch(/aubergine|courgette/i);
  });

  test('every name of the table is one the list can show', () => {
    for (const lang of ['en', 'de'] as const) {
      for (const { list } of SECOND_NAMES[lang])
        expect(
          catalogue.some((entry) => list.test(displayName(entry, lang))),
          `${lang} ${list.source}`,
        ).toBe(true);
    }
  });
});

describe('what the check finds', () => {
  const dish = (id: string, en: string, de: string, uses: readonly string[] = ['food']) => ({
    components: [
      {
        id: 'c',
        lines: [{ key: 'food', ref: { kind: 'ingredient', id } }],
        steps: [{ text: { en, de }, uses }],
      },
    ],
  });

  test('a second name in either language, with the name the list shows', () => {
    expect(
      stepNameProblems(dish('fdc-169228', 'Fry the Aubergine.', 'Die Aubergine braten.'), nameOf),
    ).toEqual(['c/0 (en): "Aubergine", the list says "Eggplant"']);
    expect(
      stepNameProblems(dish('fdc-169246', 'Add the leeks.', 'Die Porreeringe zugeben.'), nameOf),
    ).toEqual(['c/0 (de): "Porreeringe", the list says "Lauch"']);
  });

  test('controls: the name of the list, and a word for another thing than the food used', () => {
    expect(
      stepNameProblems(dish('fdc-169228', 'Fry the eggplant.', 'Die Aubergine braten.'), nameOf),
    ).toEqual([]);
    // Garlic ("Knoblauch") is no leek ("Lauch"); the broth of the pot is no line of the step.
    expect(
      stepNameProblems(dish('fdc-169230', 'Skim the broth.', 'Den Porree zugeben.'), nameOf),
    ).toEqual([]);
    expect(
      stepNameProblems(dish('fdc-169228', 'Take the aubergine out.', 'Herausnehmen.', []), nameOf),
    ).toEqual([]);
  });
});

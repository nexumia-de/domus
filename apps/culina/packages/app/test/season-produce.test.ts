// The ingredient lines the season table is asked about for the entries of the lists
// (src/season/produce.ts), against what the dish page asks (src/season/dish.ts). Not proved here:
// that the dish page and the ideas agree on every shipped dish.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import type { Classic } from '@culina/engine';
import gratinFile from '../data/classics/fr/gratin-dauphinois.json';
import type { DishRecord, Notebook } from '../src/records';
import { monthOf, seasonNames } from '../src/season/dish';
import { produceOfClassic, produceOfDish } from '../src/season/produce';
import { SEASONS } from '../src/season/table';

const catalogue = (
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL('../data/ingredient-catalogue.json', import.meta.url)),
      'utf8',
    ),
  ) as { ingredients: { id: string; name: string; parentId?: string }[] }
).ingredients;
const byId = new Map(catalogue.map((e) => [e.id, e]));
const names = {
  parentOf: (id: string) => byId.get(id)?.parentId,
  nameOf: (id: string) => byId.get(id)?.name ?? id,
};

test('a shipped dish: its ingredient lines, the potatoes of the gratin in August', () => {
  const gratin = gratinFile as unknown as Classic;
  const lines = produceOfClassic(gratin);
  expect(lines.some((l) => l.ingredient !== undefined)).toBe(true);
  expect(produceOfClassic(gratin)).toBe(lines);
  // The same answer as the dish page's (e2e/dish-season.mjs): potatoes in August, none in November.
  expect(seasonNames(lines, monthOf('2026-08-15'), SEASONS, names)).toEqual([
    'Potatoes, white, flesh and skin',
  ]);
  expect(seasonNames(lines, monthOf('2026-11-15'), SEASONS, names)).toEqual([]);
});

test('an own dish: slots and the lines of its components, optional ones marked', () => {
  const nb = {
    components: [
      {
        id: 'c-sauce',
        lines: [
          { ref: { kind: 'ingredient', id: 'fdc-168389' } },
          { ref: { kind: 'component', id: 'c-sauce' } },
        ],
      },
    ],
  } as unknown as Notebook;
  const dish = {
    id: 'd',
    slots: [
      { role: 'main', ref: { kind: 'ingredient', id: 'fdc-167762' } },
      { role: 'garnish', ref: { kind: 'ingredient', id: 'fdc-1' }, optional: true },
      { role: 'sauce', ref: { kind: 'component', id: 'c-sauce' } },
      { role: 'side', ref: { kind: 'component', id: 'c-sauce' }, optional: true },
    ],
  } as unknown as DishRecord;
  expect(produceOfDish(nb, dish)).toEqual([
    { ingredient: 'fdc-167762', optional: false },
    { ingredient: 'fdc-1', optional: true },
    { ingredient: 'fdc-168389', optional: false },
  ]);
  // The strawberries of the slot and the asparagus of the component are in season in May; the
  // optional slots add nothing.
  expect(seasonNames(produceOfDish(nb, dish), 5, SEASONS, names)).toEqual([
    'Strawberries',
    'Asparagus',
  ]);
});

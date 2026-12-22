// "Proven together": the table read in both directions, the rows for a dish, and the shipped file
// against the catalogue. What a cook thinks of the pairs is tested nowhere: the table is the
// project's own judgement, written by an AI model.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { AFFINITIES, affinityRows, affinityTable } from '../src/pairing/affinity';

const table = affinityTable({
  tomato: ['basil', 'garlic', 'oil'],
  garlic: ['oil', 'parsley'],
  rice: ['peas'],
});
const parents: Record<string, string> = {
  'my-tomato': 'roma',
  roma: 'tomato',
  'thai-basil': 'basil',
};
const names = {
  parentOf: (id: string) => parents[id],
  nameOf: (id: string) => `name of ${id}`,
};
const line = (ingredient: string) => ({ ingredient, name: ingredient.toUpperCase() });

test("a pair holds in both directions, a row's own partners first", () => {
  expect(table.get('garlic')).toEqual(['oil', 'parsley', 'tomato']);
  expect(table.get('basil')).toEqual(['tomato']);
});

test('the partners most lines name come first, each with the lines it goes with', () => {
  expect(affinityRows([line('tomato'), line('garlic')], table, names)).toEqual([
    { ingredient: 'oil', name: 'name of oil', with: ['TOMATO', 'GARLIC'] },
    { ingredient: 'basil', name: 'name of basil', with: ['TOMATO'] },
    { ingredient: 'parsley', name: 'name of parsley', with: ['GARLIC'] },
  ]);
});

test('an ingredient stands for its nearest ancestor the table names', () => {
  expect(affinityRows([line('my-tomato')], table, names).map((r) => r.ingredient)).toEqual([
    'basil',
    'garlic',
    'oil',
  ]);
});

test('nothing that is in the dish is offered, as itself, as its group or as a member of it', () => {
  expect(
    affinityRows([line('tomato'), line('thai-basil')], table, names).map((r) => r.ingredient),
  ).toEqual(['garlic', 'oil']);
  // Two lines of the same ingredient count once.
  expect(affinityRows([line('tomato'), line('my-tomato')], table, names)[0]?.with).toEqual([
    'TOMATO',
  ]);
});

test('an ingredient the table does not know gives nothing; the limit holds', () => {
  expect(affinityRows([line('quince')], table, names)).toEqual([]);
  expect(affinityRows([line('tomato')], table, names, 2)).toHaveLength(2);
});

test('the shipped table names only ingredients of the catalogue, none with itself', () => {
  const catalogue = JSON.parse(
    readFileSync(new URL('../data/ingredient-catalogue.json', import.meta.url), 'utf8'),
  ) as { ingredients: { id: string }[] };
  const ids = new Set(catalogue.ingredients.map((i) => i.id));
  expect(AFFINITIES.size).toBeGreaterThan(80);
  for (const [id, partners] of AFFINITIES) {
    expect(ids.has(id), id).toBe(true);
    expect(partners.includes(id), id).toBe(false);
    expect(new Set(partners).size, id).toBe(partners.length);
  }
  // Tomato with basil, garlic and olive oil: the pairs the computed data did not give.
  expect(AFFINITIES.get('fdc-group-tomatoes')).toEqual(
    expect.arrayContaining(['fdc-172232', 'fdc-169230', 'fdc-171413']),
  );
});

test('the shipped file: 120 ingredients with five or more partners, and a header that says what it is', () => {
  const file = JSON.parse(
    readFileSync(new URL('../data/affinities.json', import.meta.url), 'utf8'),
  ) as {
    written: string;
    basis: string;
    reviewedByCook: boolean;
    pairs: Record<string, string[]>;
  };
  expect(file.written).toBe('2026-12-20');
  expect(file.basis).toContain('written by an AI model');
  expect(file.basis).toContain('checked by no cook');
  expect(file.reviewedByCook).toBe(false);
  const rows = Object.entries(file.pairs);
  expect(rows.length).toBeGreaterThanOrEqual(120);
  for (const [id, partners] of rows) {
    expect(partners.length, id).toBeGreaterThanOrEqual(5);
    // Every row has a second way to be reached: the pair holds both ways when the table is read.
    for (const partner of partners) expect(AFFINITIES.get(partner), partner).toContain(id);
  }
  // The common ones a cook starts from are all there.
  for (const id of [
    'fdc-169230',
    'fdc-170000',
    'fdc-170393',
    'fdc-group-mushrooms',
    'fdc-171412',
    'fdc-174277',
    'fdc-168156',
    'fdc-170172',
  ])
    expect(file.pairs[id], id).toBeDefined();
});

test('no list of the shipped file names a group and a member of it: the more specific stays', () => {
  const catalogue = JSON.parse(
    readFileSync(new URL('../data/ingredient-catalogue.json', import.meta.url), 'utf8'),
  ) as { ingredients: { id: string; parentId?: string }[] };
  const parentOf = new Map(catalogue.ingredients.map((i) => [i.id, i.parentId]));
  const above = (id: string): string[] => {
    const out: string[] = [];
    for (let at = parentOf.get(id); at !== undefined && !out.includes(at); at = parentOf.get(at))
      out.push(at);
    return out;
  };
  const file = JSON.parse(
    readFileSync(new URL('../data/affinities.json', import.meta.url), 'utf8'),
  ) as { pairs: Record<string, string[]> };
  const both: string[] = [];
  for (const [id, partners] of Object.entries(file.pairs))
    for (const member of partners)
      for (const group of above(member))
        if (partners.includes(group)) both.push(`${id}: ${group} and its member ${member}`);
  expect(both).toEqual([]);
  // The check sees the fault: a list with a group and its member is found.
  const sample = ['fdc-169251', 'fdc-group-mushrooms'];
  expect(sample.filter((m) => above(m).some((g) => sample.includes(g)))).toEqual(['fdc-169251']);
});

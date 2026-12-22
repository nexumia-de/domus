// The fit of every candidate with what is in the pan, as the app names it (`fitView`). The pairing
// data and the table of pairs are constructed; the shipped files are in pairing-fit-data.test.ts.
import { expect, test } from 'vitest';
import { affinityTable } from '../src/pairing/affinity';
import { preparePairings } from '../src/pairing/load';
import { fitView } from '../src/pairing/view';

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const loaded = preparePairings(
  {
    entities: [
      { id: 1, alias: 'tomato', name: 'Tomato', category: 'vegetable', molecules: range(1, 20) },
      { id: 2, alias: 'basil', name: 'Basil', category: 'herb', molecules: range(8, 27) },
      { id: 3, alias: 'cheese', name: 'Cheese', category: 'dairy', molecules: range(30, 49) },
      { id: 4, alias: 'apple', name: 'Apple', category: 'fruit', molecules: range(40, 59) },
      { id: 5, alias: 'rice', name: 'Rice', category: 'cereal', molecules: range(60, 79) },
    ],
    molecules: {},
  },
  new Map([
    ['fdc-group-tomatoes', 1],
    ['fdc-1', 1],
    ['fdc-2', 2],
    ['fdc-3', 3],
    ['fdc-4', 4],
    ['fdc-5', 5],
  ]),
);
// fdc-1 and fdc-1b are tomatoes of one group; own-1 is the cook's own under fdc-1; fdc-oil has no
// link and no parent.
const parents: Record<string, string> = {
  'fdc-1': 'fdc-group-tomatoes',
  'fdc-1b': 'fdc-group-tomatoes',
  'own-1': 'fdc-1',
};
const names = {
  parentOf: (id: string) => parents[id],
  nameOf: (id: string) => `name of ${id}`,
};
const table = affinityTable({ 'fdc-group-tomatoes': ['fdc-oil', 'fdc-2'] });
const candidates = [
  'fdc-oil',
  'fdc-5',
  'fdc-group-tomatoes',
  'own-1',
  'fdc-1b',
  'fdc-4',
  'fdc-3',
  'fdc-2',
  'fdc-1',
];

test('every candidate gets a band; what the data cannot say comes last as none', () => {
  const view = fitView(
    [{ ingredient: 'fdc-1', name: 'My tomatoes' }],
    candidates,
    loaded,
    names,
    table,
  );
  expect(view.known).toBe(true);
  // Changed on purpose with the curated bands: the cook's table decides first (strong; a pan of
  // one needs one pair), then how early the table names a partner (oil is the tomatoes' first), the
  // flavour data only breaks a tie and gives `little` below.
  expect(view.rows).toEqual([
    // No link, so no flavour data, and still strong: the table pairs it with the pan.
    {
      ingredient: 'fdc-oil',
      name: 'name of fdc-oil',
      band: 'strong',
      with: [],
      proven: ['My tomatoes'],
    },
    {
      ingredient: 'fdc-2',
      name: 'name of fdc-2',
      band: 'strong',
      with: ['My tomatoes'],
      proven: ['My tomatoes'],
    },
    // A sibling of the pan's tomato is kept; it is measured against nothing else and scores 0.
    { ingredient: 'fdc-1b', name: 'name of fdc-1b', band: 'little', with: [], proven: [] },
    { ingredient: 'fdc-3', name: 'name of fdc-3', band: 'little', with: [], proven: [] },
    { ingredient: 'fdc-4', name: 'name of fdc-4', band: 'little', with: [], proven: [] },
    // Rice shares no molecules with anything, so it has no usual to measure by.
    { ingredient: 'fdc-5', name: 'name of fdc-5', band: 'none', with: [], proven: [] },
  ]);
});

test('what is in the pan, as itself, as its group or as a member, is not offered', () => {
  const offered = fitView(
    [{ ingredient: 'fdc-1', name: 'My tomatoes' }],
    candidates,
    loaded,
    names,
    table,
  ).rows.map((row) => row.ingredient);
  for (const id of ['fdc-1', 'fdc-group-tomatoes', 'own-1']) expect(offered).not.toContain(id);
});

test('two lines of one ingredient count once, named by the first', () => {
  const view = fitView(
    [
      { ingredient: 'fdc-2', name: 'Basil' },
      { ingredient: 'fdc-2', name: 'More basil' },
    ],
    ['fdc-1'],
    loaded,
    names,
    table,
  );
  expect(view.rows).toEqual([
    {
      ingredient: 'fdc-1',
      name: 'name of fdc-1',
      band: 'strong',
      with: ['Basil'],
      proven: ['Basil'],
    },
  ]);
});

// Changed on purpose: a pan the flavour data does not know is still ranked by the cook's table.
test('a pan the flavour data does not know: the cook table still ranks, through the group', () => {
  const view = fitView([{ ingredient: 'fdc-oil', name: 'Oil' }], candidates, loaded, names, table);
  expect(view.known).toBe(true);
  expect(view.rows.every((row) => row.with.length === 0)).toBe(true);
  const strong = view.rows.filter((row) => row.band === 'strong').map((row) => row.ingredient);
  expect(strong).toEqual(['fdc-group-tomatoes', 'own-1', 'fdc-1b', 'fdc-1']);
  expect(view.rows.slice(4).every((row) => row.band === 'none')).toBe(true);
  expect(view.rows.map((row) => row.ingredient)).toEqual([
    ...strong,
    ...candidates.filter((c) => c !== 'fdc-oil' && !strong.includes(c)),
  ]);
});

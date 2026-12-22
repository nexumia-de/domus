// "Goes with" ranks by the same rule as "Cooking now": the kitchen table gives the proven rows,
// shared flavour compounds alone give "might". The data is constructed.
import { expect, test } from 'vitest';
import { affinityTable } from '../src/pairing/affinity';
import { goesWith } from '../src/pairing/goes-with';
import { preparePairings } from '../src/pairing/load';

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const loaded = preparePairings(
  {
    entities: [
      { id: 1, alias: 'tomato', name: 'Tomato', category: 'vegetable', molecules: range(1, 20) },
      { id: 2, alias: 'basil', name: 'Basil', category: 'herb', molecules: range(8, 27) },
      { id: 3, alias: 'cheese', name: 'Cheese', category: 'dairy', molecules: range(30, 49) },
    ],
    molecules: {},
  },
  new Map([
    ['fdc-1', 1],
    ['fdc-2', 2],
    ['fdc-3', 3],
  ]),
);
const names = { parentOf: () => undefined, nameOf: (id: string) => id };
const lines = [{ ingredient: 'fdc-1', name: 'Tomato' }];

test('the kitchen table gives the proven rows, with the dish line they go with', () => {
  const found = goesWith(lines, affinityTable({ 'fdc-1': ['fdc-3'] }), undefined, names);
  expect(found.proven.map((r) => r.ingredient)).toEqual(['fdc-3']);
  expect(found.proven[0]?.with).toEqual(['Tomato']);
  expect(found.might).toEqual([]);
});

test('what only the flavour data finds is "might", and what the table has is not repeated', () => {
  const found = goesWith(lines, affinityTable({ 'fdc-1': ['fdc-3'] }), loaded, names);
  expect(found.proven.map((r) => r.ingredient)).toEqual(['fdc-3']);
  expect(found.might.map((r) => r.ingredient)).toEqual(['fdc-2']);
});

test('without data and table nothing is offered', () => {
  expect(goesWith(lines, affinityTable({}), undefined, names)).toEqual({ proven: [], might: [] });
});

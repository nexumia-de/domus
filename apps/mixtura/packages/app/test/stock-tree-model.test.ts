/* eslint-disable @typescript-eslint/no-non-null-assertion -- the fixture is known */
import { buildTree } from '@mixtura/engine';
import { expect, test } from 'vitest';
import {
  clearTargets,
  markTargets,
  buildStockTree,
  countPresent,
  firstMatch,
  viewRows,
  type Show,
} from '../src/screens/stock/tree-model';
import type { StockRecords } from '../src/stock/state';
import { fixtureIngredients } from './browse-fixture';

const built = buildTree([...fixtureIngredients]);
if (!built.ok) throw new Error('fixture tree');
const tree = built.tree;
const rec = (...ids: string[]): StockRecords =>
  new Map(ids.map((id) => [id, { ingredientId: id, present: true }]));
const roots = (records: StockRecords) =>
  buildStockTree(tree, records, new Map([['gin', 2]]), 'Other');
const ids = (rows: { node: { id: string } }[]): string[] => rows.map((r) => r.node.id);
const none = new Set<string>();
const view = (r: StockRecords, q = '', show: Show = 'all', open: Set<string> = none) =>
  viewRows(roots(r), { q, show, expanded: open });

test('groups are the roots with children by name; childless roots go into one group at the end', () => {
  const all = roots(rec());
  expect(all.map((n) => n.name)).toEqual([
    'Fortified wine',
    'Juices',
    'Spirits',
    'Syrups',
    'Other',
  ]);
  expect(all.at(-1)!.children.map((n) => n.name)).toEqual(['Crème de Cacao', 'Soda']);
  expect(all.at(-1)!.synthetic).toBe(true);
});

test('a group counts everything marked in it, a type like a product', () => {
  const group = (...marked: string[]) => roots(rec(...marked)).find((n) => n.id === 'spirits')!;
  expect(group().marked).toBe(0);
  expect(group('gin').marked).toBe(1);
  expect(group('london-gin', 'cognac').marked).toBe(2);
  expect(group('gin', 'london-gin', 'cognac').marked).toBe(3);
  expect(group('spirits').marked).toBe(0); // its own tick says it
  expect(group('gin').children.find((n) => n.id === 'gin')!.present).toBe(true);
  expect(roots(rec('soda')).at(-1)!.marked).toBe(1);
  expect(countPresent(roots(rec('gin', 'cognac', 'lime')))).toBe(3);
  expect(countPresent(roots(rec('spirits', 'gin', 'soda')))).toBe(3);
});

test('a record with present false is not in stock, like no record', () => {
  const records: StockRecords = new Map([['cognac', { ingredientId: 'cognac', present: false }]]);
  const spirits = roots(records).find((n) => n.id === 'spirits')!;
  expect(spirits.children.map((n) => n.present)).toEqual([false, false, false]);
  expect(spirits.marked).toBe(0);
});

test('without a search the groups are closed until opened', () => {
  expect(ids(view(rec()).rows)).toEqual(['wines', 'juices', 'spirits', 'syrups', '__other']);
  const open = view(rec(), '', 'all', new Set(['spirits'])).rows;
  expect(ids(open)).toEqual([
    'wines',
    'juices',
    'spirits',
    'cognac',
    'gin',
    'rum',
    'syrups',
    '__other',
  ]);
  expect(open.find((r) => r.node.id === 'gin')!.expanded).toBe(false);
});

test('a search is one flat list, best match first, each row with its place', () => {
  const { rows, matches } = view(rec(), 'gin');
  expect(rows.map((r) => [r.node.id, r.path])).toEqual([
    ['gin', 'Spirits'],
    ['london-gin', 'Spirits › Gin'],
  ]);
  expect(matches.map((n) => n.id)).toEqual(['gin', 'london-gin']);
  expect(rows.every((r) => r.expanded === null && r.depth === 0)).toBe(true);
  expect(view(rec(), 'CREME').rows.map((r) => r.path)).toEqual(['Other']);
  expect(view(rec(), 'zzz').rows).toEqual([]);
});

test('a group found by its name brings what is in it, after the hits by name', () => {
  expect(ids(view(rec(), 'spirits').rows)).toEqual([
    'spirits',
    'cognac',
    'gin',
    'london-gin',
    'rum',
  ]);
  // The words are not spread over an ingredient and its group: this can still be created.
  expect(view(rec(), 'rum spirits').rows).toEqual([]);
});

test('the show choice narrows a search too', () => {
  expect(ids(view(rec('gin'), 'gin', 'in').rows)).toEqual(['gin']);
  expect(ids(view(rec('gin'), 'gin', 'out').rows)).toEqual(['london-gin']);
});

test('the show choice keeps what is in stock or not, with the groups above it', () => {
  const r = rec('london-gin', 'lime');
  expect(ids(view(r, '', 'in').rows)).toEqual(['juices', 'lime', 'spirits', 'gin', 'london-gin']);
  const out = ids(view(r, '', 'out').rows);
  expect(out).not.toContain('lime');
  expect(out).toContain('cognac');
});

test('quick entry: an exact name beats a prefix, a prefix beats other hits', () => {
  expect(firstMatch(roots(rec()), 'gin')!.id).toBe('gin');
  expect(firstMatch(roots(rec()), 'london')!.id).toBe('london-gin');
  expect(firstMatch(roots(rec()), 'soda')!.id).toBe('soda');
  expect(firstMatch(roots(rec()), 'nothing')).toBeUndefined();
  expect(firstMatch(roots(rec()), '-')).toBeUndefined();
});

test('Mark All Visible takes leaves not yet marked; Clear Visible takes every marked match', () => {
  const { matches } = view(rec('gin'), 'gin');
  expect(markTargets(matches).map((n) => n.id)).toEqual(['london-gin']);
  expect(clearTargets(matches).map((n) => n.id)).toEqual(['gin']);
});

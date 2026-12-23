/* eslint-disable @typescript-eslint/no-non-null-assertion -- the seed is known; a missing entry should fail the test */
// The order of search results (docs/screens-browse.md#search-order), as vectors on the built-in
// data: the same functions order the drinks, the stock and the ingredient sheets here and the
// native app's lists (core.ts). Does not prove the screens; e2e/browse.mjs and e2e/stock.mjs do.
import { expect, test } from 'vitest';
import { buildStockTree, drinkCounts, orderDrinks, viewRows } from '../src/core';
import { applyFilters } from '../src/screens/browse/filters';
import { searchBy, searchText } from '../src/screens/browse/search';
import { searchIngredients } from '../src/screens/spec/ingredient-search';
import { seedModel } from './browse-fixture';

const model = seedModel();
const drinks = (q: string, sort: 'name' | 'template' = 'name'): string[] =>
  orderDrinks(model, applyFilters(model, { q }), q, sort).map((d) => d.spec.name);
const stock = (q: string): string[] =>
  viewRows(buildStockTree(model.tree, new Map(), drinkCounts(model), 'Other'), {
    q,
    show: 'all',
    expanded: new Set(),
  }).matches.map((n) => n.name);
const ingredients = (q: string): string[] =>
  searchIngredients(model, q).map((id) => model.ingredientName(id)!);

test.each([
  ['negroni', 'Negroni'],
  ['martini', 'Martini'],
  ['margarita', 'Margarita'],
  ['old fashioned', 'Old Fashioned'],
  ['Old-Fashioned', 'Old Fashioned'],
  ['gin and tonic', 'Gin & Tonic'],
  ['gin & tonic', 'Gin & Tonic'],
  ['bees knees', 'Bee’s Knees'],
  ["bee's knees", 'Bee’s Knees'],
  ['corpse reviver no 2', 'Corpse Reviver №2'],
])('drinks: "%s" lists %s first', (q, first) => {
  expect(drinks(q)[0]).toBe(first);
  expect(drinks(q, 'template')[0]).toBe(first);
});

test('"gin" lists Gin first in the stock and in the ingredient sheets', () => {
  expect(stock('gin')[0]).toBe('Gin');
  expect(ingredients('gin')[0]).toBe('Gin');
});

test('the ranks: exact, starts with the words, words of the name, inside a word, other text', () => {
  const items = [
    { name: 'Virgin Mary', other: '' },
    { name: 'Martini', other: 'London Dry Gin' },
    { name: 'Pink Gin', other: '' },
    { name: 'Dry Gin', other: '' },
    { name: 'Ginger', other: '' },
    { name: 'Gin Fizz', other: '' },
    { name: 'Gin', other: '' },
    { name: 'Rum', other: '' },
  ];
  expect(searchBy(items, ' GIN ', (i) => i).map((i) => i.name)).toEqual([
    'Gin',
    'Gin Fizz',
    'Ginger',
    'Dry Gin',
    'Pink Gin',
    'Virgin Mary',
    'Martini',
  ]);
});

test('every word is needed, in the name or in the other text', () => {
  const items = [
    { name: 'Negroni', other: 'Campari' },
    { name: 'Negroni Sbagliato', other: 'Prosecco' },
  ];
  expect(searchBy(items, 'campari negroni', (i) => i).map((i) => i.name)).toEqual(['Negroni']);
  expect(searchBy(items, 'negroni gin', (i) => i)).toEqual([]);
});

test('without a letter or digit nothing is searched and the chosen order stays', () => {
  expect(searchBy(['b', 'a'], ' - ', (name) => ({ name }))).toEqual(['b', 'a']);
  expect(drinks('', 'template')).not.toEqual(drinks(''));
  expect(drinks('')).toEqual(model.drinks.map((d) => d.spec.name));
});

test('text for searching: accents, case, hyphens and "&" do not matter', () => {
  expect(searchText('  Crème-de Cacao & Co. ')).toBe('creme de cacao and co');
});

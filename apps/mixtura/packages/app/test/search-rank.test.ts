/* eslint-disable @typescript-eslint/no-non-null-assertion -- the seed is known; a missing entry should fail the test */
// The order of search results (docs/screens-browse.md#search-order), as vectors on the built-in
// data: the same functions order the drinks, the stock and the ingredient sheets here and the
// native app's lists (core.ts). Does not prove the screens; e2e/browse.mjs and e2e/stock.mjs do.
import { describe, expect, test } from 'vitest';
import { buildStockTree, drinkCounts, orderDrinks, viewRows } from '../src/core';
import { blankForm, checkForm, formOf } from '../src/screens/editor/ingredient-form';
import { pickerVM } from '../src/screens/editor/picker-vm';
import { applyFilters } from '../src/screens/browse/filters';
import { seedInGerman } from '../src/de/seed';
import { searchBy, searchText } from '../src/screens/browse/search';
import { searchIngredients } from '../src/screens/spec/ingredient-search';
import { seedModel } from './browse-fixture';

const model = seedModel();
const german = seedModel(seedInGerman);
const drinks = (q: string, sort: 'name' | 'template' = 'name'): string[] =>
  orderDrinks(model, applyFilters(model, { q }), q, sort).map((d) => d.spec.name);
const stock = (q: string, from = model): string[] =>
  viewRows(buildStockTree(from.tree, new Map(), drinkCounts(from), 'Other'), {
    q,
    show: 'all',
    expanded: new Set(),
  }).matches.map((n) => n.name);
const ingredients = (q: string, from = model): string[] =>
  searchIngredients(from, q).map((id) => from.ingredientName(id)!);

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

describe('with the German names', () => {
  test.each([
    ['Limettensaft', 'Limettensaft'],
    ['lime juice', 'Limettensaft'],
    ['Zuckersirup', 'Zuckersirup'],
    ['simple syrup', 'Zuckersirup'],
    ['weisswein', 'Weißwein'],
    ['Weißwein', 'Weißwein'],
    ['white wine', 'Weißwein'],
    ['wodka', 'Wodka'],
    ['vodka', 'Wodka'],
    ['Eiweiß', 'Eiweiß'],
    ['egg white', 'Eiweiß'],
    ['campari', 'Campari'],
  ])('"%s" lists %s first in the stock and in the ingredient sheets', (q, first) => {
    expect(stock(q, german)[0]).toBe(first);
    expect(ingredients(q, german)[0]).toBe(first);
  });

  test('a group is found by both names, with what is in it', () => {
    for (const q of ['Säfte', 'juices']) {
      const found = stock(q, german);
      expect(found[0], q).toBe('Säfte');
      expect(found, q).toContain('Tomatensaft');
    }
  });

  test('a drink is found by both names of an ingredient', () => {
    const by = (q: string): string[] => applyFilters(german, { q }).map((d) => d.spec.name);
    expect(by('limettensaft')).toContain('Daiquiri');
    // "lime juice" is two words, which also find lime and another juice.
    expect(by('lime juice')).toEqual(expect.arrayContaining(by('limettensaft')));
    // Two words of two languages in one search.
    expect(by('daiquiri limettensaft simple')).toContain('Daiquiri');
  });

  test('the lists sort by the name shown', () => {
    const roots = buildStockTree(german.tree, new Map(), drinkCounts(german), 'Sonstiges');
    const names = roots.slice(0, -1).map((n) => n.name);
    expect(names).toEqual([...names].sort(new Intl.Collator('de').compare));
    expect(names).toContain('Spirituosen');
  });

  test('neither name can be created a second time', () => {
    const heading = { search: '', browse: '', start: '' };
    const create = (query: string): string | undefined =>
      pickerVM(german, { lineKey: 'a', query, focus: false, path: null }, heading).create;
    expect(create('Limettensaft')).toBeUndefined();
    expect(create('Lime Juice')).toBeUndefined();
    expect(create('Limettensaft vom Markt')).toBe('Limettensaft vom Markt');
    const error = (name: string): string | undefined =>
      checkForm({ ...blankForm(name), parentId: 'juices' }, german.tree).errors.name;
    expect(error('Limettensaft')).toBeTruthy();
    expect(error('lime juice')).toBeTruthy();
    expect(error('Limettensaft vom Markt')).toBeUndefined();
  });

  test('an own ingredient made before under a name the data has now can still be edited', () => {
    const own = { id: 'u-1', name: 'Limettensaft', level: 'product', parentId: 'juices' } as const;
    const tree = { ...german.tree, ids: [...german.tree.ids, own.id] };
    tree.byId = new Map([...german.tree.byId, [own.id, own]]);
    expect(checkForm({ ...formOf(own), abv: '1' }, tree).ok).toBe(true);
    expect(checkForm({ ...formOf(own), name: 'Zitronensaft' }, tree).ok).toBe(false);
  });
});

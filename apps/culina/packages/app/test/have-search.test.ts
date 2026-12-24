// "What I have" (issues 228 and 251) on the shipped catalogue: the search lists the food itself first, in
// English and German, and the foods offered before anything is ticked. Not proved: a browser
// (e2e/what-i-have.mjs), whether these sixteen foods are the ones a cook has.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import type { Lang } from '@culina/engine';
import { readCatalogue } from '../src/catalogue/load';
import { belowOf } from '../src/characters/classes';
import { STARTERS, startersOf } from '../src/cooking/starters';
import { offeredIngredients, searchRows, type CookingRow } from '../src/cooking/view';
import { displayName, withEnglishNames } from '../src/shared/names';
import { nameRank } from '../src/shared/name-rank';
import { STAPLES } from '../src/stock/staples';

const catalogue =
  readCatalogue(
    JSON.parse(
      readFileSync(
        fileURLToPath(new URL('../data/ingredient-catalogue.json', import.meta.url)),
        'utf8',
      ),
    ),
  ) ?? [];
const byId = new Map(catalogue.map((r) => [r.id, r]));
const lookup = (id: string) => byId.get(id);
const offered = (lang: Lang, meatFree = false) =>
  offeredIngredients(catalogue, meatFree, lookup, belowOf(catalogue), lang).records;
const rowsOf = (lang: Lang): CookingRow[] =>
  offered(lang).map((r) => ({
    ingredient: r.id,
    name: displayName(r, lang),
    band: 'none',
    with: [],
    proven: [],
  }));
const search = (text: string, lang: Lang): string[] =>
  searchRows(rowsOf(lang), lookup, text, lang).map((r) => r.name);

describe('the search lists the food itself first', () => {
  test.each<[Lang, string, string]>([
    ['en', 'chicken', 'Chicken'],
    ['en', 'cauliflower', 'Cauliflower'],
    ['en', 'rice', 'Rice'],
    ['en', 'egg', 'Egg'],
    ['en', 'potato', 'Potatoes'],
    ['en', 'onion', 'Onions'],
    ['en', 'tomato', 'Tomatoes'],
    ['en', 'carrot', 'Carrots'],
    ['en', 'mushroom', 'Mushrooms'],
    ['en', 'cream', 'Cream'],
    ['en', 'milk', 'Milk'],
    // Everyday words the catalogue's names do not hold (issue 251).
    ['en', 'minced beef', 'Ground beef'],
    ['en', 'beef mince', 'Ground beef'],
    ['en', 'courgette', 'Zucchini'],
    ['en', 'prawns', 'Shrimp'],
    ['en', 'spring onion', 'Spring onions'],
    ['en', 'cornflour', 'Cornstarch'],
    // No alias of another food may come before it ("Morello cherries" did).
    ['en', 'morel', 'Mushrooms, morel'],
    ['de', 'huhn', 'Huhn'],
    ['de', 'hähnchen', 'Hähnchen'],
    ['de', 'blumenkohl', 'Blumenkohl'],
    ['de', 'reis', 'Reis'],
    ['de', 'ei', 'Eier'],
    ['de', 'kartoffel', 'Kartoffeln'],
    ['de', 'zwiebel', 'Zwiebeln'],
    ['de', 'tomate', 'Tomaten'],
    ['de', 'apfel', 'Äpfel'],
    ['de', 'milch', 'Milch'],
    // The vegetable, not the powder; ice cream, not eggs.
    ['de', 'paprika', 'Paprikaschoten'],
    ['de', 'eis', 'Eiscreme'],
  ])('%s "%s" gives %s first', (lang, text, first) => {
    expect(search(text, lang)[0]).toBe(first);
  });

  test('what is made of the food comes after it, and is still found', () => {
    const egg = search('egg', 'en');
    expect(egg.indexOf('Eggs')).toBeLessThan(egg.indexOf('Dried egg noodles'));
    const potato = search('potato', 'en');
    expect(potato.indexOf('Potatoes')).toBeLessThan(potato.indexOf('Potato flour'));
    const onion = search('onion', 'en');
    expect(onion.indexOf('Onions')).toBeLessThan(onion.indexOf('Onion powder'));
    for (const list of [egg, potato, onion]) expect(list).not.toContain(undefined);
    expect([egg, potato, onion].map((l) => l.length > 2)).toEqual([true, true, true]);
  });

  test('half a word is enough: letters at the start come before letters inside', () => {
    expect(search('potat', 'en')[0]).toBe('Potatoes');
    expect(search('kartof', 'de')[0]).toBe('Kartoffeln');
  });

  test('letters inside a name of the other language come last, a whole word of it does not', () => {
    const ham = search('ham', 'en');
    expect(ham[0]).toContain('ham');
    expect(ham).toContain('Parsnips'); // German alias Hammelmöhre
    expect(ham.indexOf('Parsnips')).toBeGreaterThan(ham.findIndex((name) => /\bham\b/.test(name)));
    expect(search('porree', 'en')[0]).toBe('Leeks');
    expect(search('leek', 'de')[0]).toBe('Lauch');
  });

  test('the words may come in another order; control: a word more finds nothing', () => {
    expect(search('coconut oil', 'en')).toContain('Oil, coconut');
    expect(search('coconut oil zzz', 'en')).toEqual([]);
  });

  test('a group and its kinds under the same name are one row, the group; kinds with a name of their own stay', () => {
    const rows = searchRows(rowsOf('en'), lookup, 'tomatoes', 'en');
    expect(rows.filter((r) => r.name === 'Tomatoes').map((r) => r.ingredient)).toEqual([
      'fdc-group-tomatoes',
    ]);
    expect(rows.map((r) => r.name)).toContain('Tomatoes, green');
    expect(search('milch', 'de').filter((name) => name === 'Milch')).toHaveLength(1);
  });

  test('a plural is an ending, not any longer word', () => {
    const rank = (name: string, text: string) => nameRank({ name }, text, 'en')?.rank;
    expect(rank('Berries', 'berry')).toBe(0);
    expect(rank('Potatoes', 'potato')).toBe(0);
    expect(rank('Eggplant', 'egg')).toBe(2);
    expect(rank('Eggs', 'ham')).toBeUndefined();
  });
});

describe('a food found through another English word', () => {
  const rows = (text: string, lang: Lang) => searchRows(rowsOf(lang), lookup, text, lang);
  test('the row says the word it was found through, in both languages', () => {
    expect(rows('minced beef', 'en')[0]).toMatchObject({ alias: 'Minced beef' });
    expect(rows('courgette', 'de')[0]).toMatchObject({ name: 'Zucchini', alias: 'Courgettes' });
  });
  test('control: found by the shown name it says nothing', () => {
    expect(rows('ground beef', 'en')[0]).toMatchObject({ name: 'Ground beef' });
    expect(rows('ground beef', 'en')[0]?.alias).toBeUndefined();
  });
  test("the cook's own copy, taken before the catalogue had the word, is found by it too", () => {
    const shipped = byId.get('fdc-174036');
    if (shipped === undefined) throw new Error('no ground beef');
    const names = { ...shipped.names };
    delete names['en'];
    const copy = { ...shipped, names };
    const found = (own: typeof shipped) =>
      searchRows(rowsOf('en'), (id) => (id === own.id ? own : lookup(id)), 'minced beef', 'en').map(
        (r) => r.ingredient,
      );
    expect(found(copy)).not.toContain(copy.id);
    expect(found(withEnglishNames(copy, shipped))[0]).toBe(copy.id);
  });
});

describe('the foods offered before anything is ticked', () => {
  test.each<Lang>(['en', 'de'])('%s: a tapped food keeps its name as a chip', (lang) => {
    // The chip shows `displayName` (`ingredientLabel`, src/classics/names.ts).
    for (const { id, name } of startersOf(offered(lang), [], lang))
      expect(name, id).toBe(displayName(byId.get(id) ?? { name: '' }, lang));
  });

  test('twelve to sixteen, each of the catalogue, none twice, none a staple', () => {
    expect(STARTERS.length).toBeGreaterThanOrEqual(12);
    expect(STARTERS.length).toBeLessThanOrEqual(16);
    expect(new Set(STARTERS.map((s) => s.id)).size).toBe(STARTERS.length);
    expect(STARTERS.filter((s) => !byId.has(s.id))).toEqual([]);
    expect(STARTERS.filter((s) => STAPLES.some((staple) => staple.id === s.id))).toEqual([]);
  });

  test('what is ticked is not offered again; without meat and fish neither chicken, beef nor fish', () => {
    const names = (ticked: string[], meatFree = false) =>
      startersOf(offered('en', meatFree), ticked, 'en').map((s) => s.name);
    expect(names([])).toHaveLength(STARTERS.length);
    expect(names([])).toEqual(expect.arrayContaining(['Chicken', 'Ground beef', 'Fish', 'Eggs']));
    expect(names(['fdc-group-chicken'])).not.toContain('Chicken');
    const free = names([], true);
    for (const name of ['Chicken', 'Ground beef', 'Fish']) expect(free).not.toContain(name);
    expect(free).toHaveLength(STARTERS.length - 3);
  });
});

// The search over the notebook's own entries (the editors' picker, the stock's quick entry), on the
// shipped catalogue: what was picked by another name is found by it again.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Lang } from '@culina/engine';
import { readCatalogue } from '../src/catalogue/load';
import type { IngredientRecord } from '../src/records';
import { displayName } from '../src/shared/names';
import { searchNotebook } from '../src/shared/notebook-search';
import { candidates } from '../src/stock/candidates';

const entries =
  readCatalogue(
    JSON.parse(readFileSync(new URL('../data/ingredient-catalogue.json', import.meta.url), 'utf8')),
  ) ?? [];
const byId = new Map(entries.map((e) => [e.id, e]));
const shipped = (id: string) => byId.get(id);
const nothing = () => undefined;
const entry = (id: string): IngredientRecord => {
  const found = byId.get(id);
  if (found === undefined) throw new Error(`no ${id} in the catalogue`);
  return found;
};
const zucchini = entry('fdc-169291');
const own: IngredientRecord = { id: 'mine', name: 'Courgette relish' };
/** A copy from before the catalogue had English aliases. */
const older = (record: IngredientRecord): IngredientRecord => {
  const names = { ...record.names };
  delete names['en'];
  return { ...record, names };
};
const rows = (records: readonly IngredientRecord[], lang: Lang = 'en') =>
  records.map((record) => ({ name: displayName(record, lang), record }));
const names = (found: readonly { name: string }[]) => found.map((f) => f.name);

describe('the search over the notebook', () => {
  test('a food is found by an English alias, and the row says which', () => {
    expect(searchNotebook(rows([zucchini]), 'courgette', shipped)).toEqual([
      { name: 'Zucchini', record: zucchini, through: { lang: 'en', name: 'Courgettes' } },
    ]);
  });
  test('by a German name in the English app, by the English one in the German app', () => {
    const [sprouts] = entries.filter((e) => e.names?.['de']?.name === 'Rosenkohl');
    if (sprouts === undefined) throw new Error('no sprouts');
    expect(searchNotebook(rows([sprouts]), 'rosenkohl', shipped)[0]?.through).toEqual({
      lang: 'de',
      name: 'Rosenkohl',
    });
    const german = searchNotebook(rows([sprouts], 'de'), 'brussels', shipped)[0];
    expect(german).toMatchObject({ name: 'Rosenkohl', through: { lang: 'en' } });
    expect(german?.through?.name).toMatch(/brussels/i);
  });
  test('a copy taken before the catalogue had the word is found once the catalogue is there', () => {
    const copy = rows([older(zucchini)]);
    expect(searchNotebook(copy, 'courgette', nothing)).toEqual([]);
    expect(names(searchNotebook(copy, 'courgette', shipped))).toEqual(['Zucchini']);
    expect(copy[0]?.record.names?.['en']).toBeUndefined();
  });
  test('a hit in the shown name comes first', () => {
    expect(names(searchNotebook(rows([zucchini, own]), 'courgette', shipped))).toEqual([
      'Courgette relish',
      'Zucchini',
    ]);
  });
  test('control: found by the shown name it names no other; an empty text keeps all in order', () => {
    expect(searchNotebook(rows([zucchini]), ' ZUCCH ', shipped)[0]?.through).toBeUndefined();
    expect(names(searchNotebook(rows([zucchini, own]), '  ', shipped))).toEqual([
      'Zucchini',
      'Courgette relish',
    ]);
    expect(searchNotebook(rows([zucchini, own]), 'garlic', shipped)).toEqual([]);
  });
  test('a component has only its shown name', () => {
    const items = [{ name: 'Tomato sauce' }, { name: 'Béchamel' }];
    expect(searchNotebook(items, 'sauce', shipped)).toEqual([{ name: 'Tomato sauce' }]);
    expect(names(searchNotebook(items, 'bechamel', shipped))).toEqual(['Béchamel']);
  });
});

test("the stock's quick entry finds it by the alias too", () => {
  const found = candidates([older(zucchini), own], [], 'courgette', shipped);
  expect(found.map((c) => [c.name, c.through?.name])).toEqual([
    ['Courgette relish', undefined],
    ['Zucchini', 'Courgettes'],
  ]);
});

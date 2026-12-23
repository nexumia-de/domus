// My dishes under Mine: the user's own dishes in one plain list with the name search, and above them
// the favourites, own and shipped; no other shipped dish (docs/decisions/sauces-are-parts.md). Pure:
// no browser.
import { expect, test } from 'vitest';
import type { DishEntry } from '../src/browse/entry';
import { dishRows, favouriteRows } from '../src/dishes/list';
import type { DishRecord } from '../src/records';
import { notebookGroups } from '../src/shared/notebook-rows';

const OWN_ID = 'u-0b0e7c1a-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const own = {
  id: OWN_ID,
  name: 'My soup',
  course: 'main',
  cuisine: 'de',
  slots: [],
  version: { family: OWN_ID, date: '2026-11-22' },
} as unknown as DishRecord;
const labels = { course: (c: string) => `course ${c}`, cuisine: (c: string) => `cuisine ${c}` };
const rows = dishRows([own], labels);

test('holds the own dishes, each opening its own screen, with course and cuisine', () => {
  expect(rows.map((r) => [r.origin, r.name, r.href, r.meta])).toEqual([
    ['own', 'My soup', `#/dishes/${OWN_ID}`, 'course main · cuisine de'],
  ]);
});

test('there is only the notebook group, and the search reads the name', () => {
  expect(notebookGroups(rows, undefined, '')).toEqual({ own: [rows[0]] });
  expect(notebookGroups(rows, undefined, 'SOUP').own).toEqual([rows[0]]);
  expect(notebookGroups(rows, undefined, 'pan').own).toEqual([]);
});

const entry = (origin: 'own' | 'shipped', id: string, name: string, on = true): DishEntry => ({
  key: `${origin}:${id}`,
  origin,
  id,
  name,
  href: origin === 'own' ? `#/dishes/${id}` : `#/classic/${id}`,
  course: 'main',
  characters: [],
  complete: true,
  ...(on ? { favourite: true as const } : {}),
});
const words = { ...labels, cooked: (d: string) => `cooked ${d}`, own: 'My dish' };

test('the favourites are the marked dishes of both origins, by name, an own one saying so', () => {
  const entries = [
    entry('own', OWN_ID, 'Souffl\u00e9'),
    entry('own', 'u-2', 'Not marked', false),
    entry('shipped', 'souffle', 'Souffl\u00e9'),
    entry('shipped', 'aioli', '\u00c4ioli'),
    entry('shipped', 'zander', 'Zander', false),
  ];
  const cooked = new Map([['shipped:souffle', '2026-12-01']]);
  expect(favouriteRows(entries, words, 'en', cooked).map((r) => [r.name, r.href, r.meta])).toEqual([
    ['\u00c4ioli', '#/classic/aioli', 'course main'],
    ['Souffl\u00e9', `#/dishes/${OWN_ID}`, 'course main \u00b7 My dish'],
    ['Souffl\u00e9', '#/classic/souffle', 'course main \u00b7 cooked 2026-12-01'],
  ]);
});

test('favourites of one origin only do not say whose they are; without a mark there is no row', () => {
  expect(favouriteRows([entry('own', OWN_ID, 'My soup')], words, 'en')[0]?.meta).toBe(
    'course main',
  );
  expect(favouriteRows([entry('shipped', 'a', 'A', false)], words, 'en')).toEqual([]);
});

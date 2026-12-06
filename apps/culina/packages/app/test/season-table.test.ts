// The shipped season table (data/seasons.json) against the catalogue, and what a dish page reads
// from it. What it does not prove: that a month is right. The table is the project's own
// judgement, written by an AI model, from no source (docs/season-table.md).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inSeason, seasonOf } from '@culina/engine';
import { expect, test } from 'vitest';
import { monthOf, seasonNames } from '../src/season/dish';
import { SEASON_ROWS, SEASONS } from '../src/season/table';

const read = (name: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../data/${name}`, import.meta.url)), 'utf8'));
const file = read('seasons.json') as Record<string, unknown>;
const catalogue = (
  read('ingredient-catalogue.json') as {
    ingredients: { id: string; name: string; parentId?: string }[];
  }
).ingredients;
const byId = new Map(catalogue.map((e) => [e.id, e]));
const parentOf = (id: string): string | undefined => byId.get(id)?.parentId;
const isMonth = (m: number): boolean => Number.isInteger(m) && m >= 1 && m <= 12;

test('the file says what it is: format, version, date, region, basis and licence', () => {
  expect(file['format']).toBe('culina-seasons');
  expect(file['formatVersion']).toBe(1);
  expect(file['written']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(file['region']).toBe('Germany and central Europe');
  expect(file['basis']).toContain('written by an AI model');
  expect(file['licence']).toContain('AGPL-3.0-or-later');
});

test('every entry names a catalogue ingredient once, by its name', () => {
  const ids = SEASON_ROWS.map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThan(40);
  for (const row of SEASON_ROWS) {
    expect(byId.has(row.id), `${row.id} is not in the catalogue`).toBe(true);
    expect(row.name, row.id).toBe(byId.get(row.id)?.name);
  }
});

test('months are 1 to 12, each once; a stored month is never a month of harvest', () => {
  for (const row of SEASON_ROWS) {
    const stored = row.stored ?? [];
    for (const m of [...row.months, ...stored]) expect(isMonth(m), `${row.id}: ${m}`).toBe(true);
    expect(new Set(row.months).size, row.id).toBe(row.months.length);
    expect(new Set(stored).size, row.id).toBe(stored.length);
    expect(
      stored.filter((m) => row.months.includes(m)),
      row.id,
    ).toEqual([]);
    // Nothing is in season the whole year: such a row would say nothing.
    expect(row.months.length + stored.length, row.id).toBeLessThanOrEqual(12);
    expect(row.months.length, row.id).toBeLessThan(12);
  }
});

test('an entry without months is a form that keeps, below an entry with a season', () => {
  const pantry = SEASON_ROWS.filter((r) => r.months.length === 0);
  expect(pantry.map((r) => r.id).sort()).toEqual(['fdc-168570', 'fdc-169396', 'fdc-172428']);
  for (const row of pantry) {
    expect(row.stored, row.id).toBeUndefined();
    const above = parentOf(row.id);
    expect(above !== undefined && seasonOf(above, 7, SEASONS, parentOf), row.id).toBe('fresh');
    expect(seasonOf(row.id, 7, SEASONS, parentOf), row.id).toBeUndefined();
  }
});

test('the shipped table: asparagus in May yes, in November no; pantry goods never', () => {
  const asparagus = 'fdc-168389';
  expect(seasonOf(asparagus, 5, SEASONS, parentOf)).toBe('fresh');
  expect(seasonOf(asparagus, 11, SEASONS, parentOf)).toBe('out');
  // Salt, onions and canned tomatoes have no entry: no season, in no month.
  for (const id of ['fdc-173468', 'fdc-170000', 'fdc-group-tomato-products-canned'])
    for (let m = 1; m <= 12; m++) expect(seasonOf(id, m, SEASONS, parentOf), id).toBeUndefined();
  // A variety stands for its group: a Gala apple in October, from store in February.
  expect(seasonOf('fdc-168204', 10, SEASONS, parentOf)).toBe('fresh');
  expect(seasonOf('fdc-168204', 2, SEASONS, parentOf)).toBe('stored');
  // Red cabbage has its own entry below white cabbage's.
  expect(inSeason(['fdc-169977', 'fdc-169975'], 6, SEASONS, parentOf)).toEqual(['fdc-169975']);
});

test("the produce of issue 91: from the USDA data, with a season; a variety has its group's", () => {
  const rows: [string, string, number, string][] = [
    // Cherries have one entry on their group, which the picker offers too; the sour ones their own.
    ['fdc-group-cherries', 'Cherries', 6, 'fresh'],
    ['fdc-171719', 'Cherries, sweet', 6, 'fresh'],
    ['fdc-173954', 'Cherries, sour, red', 7, 'fresh'],
    ['fdc-171697', 'Apricots', 8, 'fresh'],
    ['fdc-168163', 'Quinces', 10, 'fresh'],
    ['fdc-168163', 'Quinces', 12, 'stored'],
    ['fdc-168448', 'Pumpkin', 10, 'fresh'],
    ['fdc-168448', 'Pumpkin', 2, 'stored'],
    ['fdc-169277', 'Salsify', 1, 'fresh'],
    // Winter squash has one entry, on its group: butternut, acorn and the others take it.
    ['fdc-169295', 'Squash, winter, butternut', 10, 'fresh'],
    ['fdc-168472', 'Squash, winter, acorn', 1, 'stored'],
    ['fdc-170489', 'Squash, winter, all varieties', 9, 'fresh'],
  ];
  for (const [id, name, month, state] of rows) {
    expect(byId.get(id)?.name, id).toBe(name);
    expect(seasonOf(id, month, SEASONS, parentOf), `${name} in ${month}`).toBe(state);
  }
  expect(seasonOf('fdc-171719', 12, SEASONS, parentOf)).toBe('out');
  expect(seasonOf('fdc-173954', 6, SEASONS, parentOf)).toBe('out');
  expect(seasonOf('fdc-169277', 7, SEASONS, parentOf)).toBe('out');
  // Wild garlic has no USDA row, so no catalogue entry and no season: not claimed.
  expect(catalogue.some((e) => /wild garlic|ramson|ramps/i.test(e.name))).toBe(false);
});

const names = { parentOf, nameOf: (id: string) => byId.get(id)?.name ?? id };
const line = (ingredient: string | undefined, optional = false) =>
  ingredient === undefined ? { optional } : { ingredient, optional };

test('a dish page names the entries in season once, in the order of the lines', () => {
  // Asparagus, two tomato lines (one group), salt, a component line, an optional strawberry.
  const lines = [
    line('fdc-173468'),
    line('fdc-168389'),
    line('fdc-170457'),
    line(undefined),
    line('fdc-170456'),
    line('fdc-167762', true),
  ];
  expect(seasonNames(lines, 5, SEASONS, names)).toEqual(['Asparagus']);
  expect(seasonNames(lines, 8, SEASONS, names)).toEqual(['Tomatoes']);
  expect(seasonNames(lines, 11, SEASONS, names)).toEqual([]);
  expect(seasonNames([line('fdc-173468')], 5, SEASONS, names)).toEqual([]);
});

test('the month of a calendar day', () => {
  expect(monthOf('2026-05-31')).toBe(5);
  expect(monthOf('2026-11-01')).toBe(11);
});

// The project's own English aliases (tools/catalogue/names-en-own.json, issue 251): the overlay and
// the shipped file agree, and each word is one the catalogue's own names do not hold. Not proved:
// that these are the words a cook types; a model wrote them.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  englishSource,
  mergeEnglishNames,
  type EnglishNamesOverlay,
} from '../../../tools/catalogue/english-names.mjs';
import type { IngredientRecord } from '../src/records';
import { fold, matchesAnyName, searchableNames } from '../src/shared/names';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const shipped = read('../data/ingredient-catalogue.json') as {
  ingredients: IngredientRecord[];
  englishNamesDataset: { retrieved: string; licence: string };
};
const overlay = read('../../../tools/catalogue/names-en-own.json') as EnglishNamesOverlay;
const all = shipped.ingredients;
const aliases = Object.entries(overlay.names).flatMap(([id, own]) =>
  own.aliases.map((alias) => ({ id, alias })),
);
/** The catalogue without this overlay. */
const before = mergeEnglishNames(all, { ...overlay, names: {} }).ingredients;

describe('the overlay and the shipped file', () => {
  test('merging changes nothing, reports no unknown id, and the envelope names date and licence', () => {
    const again = mergeEnglishNames(all, overlay);
    expect(again.unknown).toEqual([]);
    expect(again.merged).toBe(Object.keys(overlay.names).length);
    expect(JSON.stringify(again.ingredients)).toBe(JSON.stringify(all));
    expect(shipped.englishNamesDataset.retrieved).toBe(overlay.dataset.date);
    expect(shipped.englishNamesDataset.licence).toBe(overlay.dataset.licence);
  });
  test('the merge keeps the German name, drops an alias the overlay no longer has, reports an unknown id', () => {
    const de = { name: 'A', source: 'x' };
    const old = { name: 'a', aliases: ['old'], source: 'x' };
    const rows = [
      { id: 'a', name: 'a', names: { de } },
      { id: 'b', name: 'b', names: { de, en: old } },
    ];
    const lay = {
      dataset: { date: '2026-12-24' },
      names: { a: { aliases: ['A2'] }, z: { aliases: ['Z'] } },
    };
    const out = mergeEnglishNames(rows, lay);
    expect(out.unknown).toEqual(['z']);
    expect(out.ingredients).toEqual([
      {
        id: 'a',
        name: 'a',
        names: { de, en: { name: 'a', aliases: ['A2'], source: englishSource('2026-12-24') } },
      },
      { id: 'b', name: 'b', names: { de } },
    ]);
  });
  test('a note names an entry of the overlay', () => {
    for (const id of Object.keys(overlay.notes ?? {})) expect(overlay.names[id], id).toBeDefined();
  });
});

describe('the words', () => {
  test('each finds nothing without the overlay, and with it the food it stands for', () => {
    expect(aliases.length).toBeGreaterThan(50);
    for (const { id, alias } of aliases) {
      expect(
        before.filter((e) => matchesAnyName(e, alias)).map((e) => e.id),
        alias,
      ).toEqual([]);
      expect(
        all.filter((e) => matchesAnyName(e, alias)).map((e) => e.id),
        alias,
      ).toContain(id);
    }
  });
  test('no word stands for two foods', () => {
    const words = aliases.map(({ alias }) => fold(alias));
    expect(words.filter((word, i) => words.indexOf(word) !== i)).toEqual([]);
  });
  test('the English name of the entry itself is listed once', () => {
    for (const { id } of aliases) {
      const entry = all.find((e) => e.id === id);
      const own =
        entry === undefined
          ? []
          : searchableNames(entry).filter((n) => n.name === entry.name && n.lang === 'en');
      const kitchen = entry?.['x-kitchen']?.en === entry?.name ? 1 : 0;
      expect(own.length - kitchen, id).toBe(1);
    }
  });
});

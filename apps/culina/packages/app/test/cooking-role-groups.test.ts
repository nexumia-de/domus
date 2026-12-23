// "What fits" by role (issue 210, src/cooking/role-groups.ts) on the shipped files: the groups in
// the order a cook looks for them, each in band order, what fits little in one last group, nothing
// lost or listed twice; one list by fit as the control; the headings and the fit in words; the kept
// choice. Whether the roles are the ones a cook would give is a judgement of the table, not tested.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { readCatalogue } from '../src/catalogue/load';
import { belowOf } from '../src/characters/classes';
import {
  ROLE_ROWS,
  fitWord,
  freshClosed,
  freshCounts,
  partHeading,
  partsOf,
  type ListPart,
} from '../src/cooking/role-groups';
import { SECTIONS, SECTION_ROWS, listedRows, sectionsOf } from '../src/cooking/sections';
import { offeredIngredients, rankPan, type CookingRow } from '../src/cooking/view';
import { AFFINITIES } from '../src/pairing/affinity';
import { preparePairings, readLinks, readPairings } from '../src/pairing/load';
import { OFFER_ROLES, offerRoleOf } from '../src/pairing/roles';
import {
  COOKING_LIST_KEY,
  parseCookingList,
  readCookingList,
  writeCookingList,
} from '../src/prefs';
import { displayName } from '../src/shared/names';
import { stringsDe, stringsEn } from '../src/strings';
import { must } from './must';

const read = (p: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8'));
const catalogue = must(readCatalogue(read('../data/ingredient-catalogue.json')));
const byId = new Map(catalogue.map((r) => [r.id, r]));
const lookup = (id: string) => byId.get(id);
const loaded = preparePairings(
  must(readPairings(read('../data/flavour-pairings.json'))),
  must(readLinks(read('../data/flavour-links.json'))),
);
const names = {
  parentOf: (id: string) => byId.get(id)?.parentId,
  nameOf: (id: string) => displayName(must(byId.get(id)), 'en'),
};
// The owner's pan: carrots, mushrooms, onions and coconut oil.
const pan = ['fdc-170393', 'fdc-group-mushrooms', 'fdc-170000', 'fdc-171412'].map((ingredient) => ({
  ingredient,
  name: names.nameOf(ingredient),
}));
const offered = offeredIngredients(catalogue, false, lookup, belowOf(catalogue), 'en').records;
const { rows } = listedRows(rankPan(pan, offered, loaded, names, AFFINITIES), '', {
  recordOf: lookup,
  loaded,
  parentOf: names.parentOf,
  isOwn: () => false,
  lang: 'en',
});
const BANDS = ['strong', 'some', 'maybe', 'little', 'none'];
const sorted = (all: readonly CookingRow[]) => all.map((r) => r.ingredient).sort();

describe('by role', () => {
  const parts = partsOf(rows, false, lookup);

  test('the roles in their order, then what fits little; none empty, nothing lost or twice', () => {
    expect(parts.map((p) => p.part)).toEqual([...OFFER_ROLES, 'rest']);
    for (const { rows: own } of parts) expect(own.length).toBeGreaterThan(0);
    expect(sorted(parts.flatMap((p) => p.rows))).toEqual(sorted(rows));
  });

  test('each group holds its role only, in band order', () => {
    for (const { part, rows: own } of parts) {
      const bands = own.map((r) => BANDS.indexOf(r.band));
      expect(bands, part).toEqual([...bands].sort((a, b) => a - b));
      if (part === 'rest') expect(own.every((r) => BANDS.indexOf(r.band) >= 3)).toBe(true);
      else
        for (const row of own) {
          expect(offerRoleOf(row.ingredient, lookup)).toBe(part);
          expect(BANDS.indexOf(row.band)).toBeLessThan(3);
        }
    }
  });

  test('the first rows are what a cook looks for: garlic a spice, soy sauce for the sauce', () => {
    const first = (part: ListPart) =>
      must(parts.find((p) => p.part === part))
        .rows.slice(0, ROLE_ROWS)
        .map((r) => r.ingredient);
    expect(first('spice')).toContain('fdc-169230');
    expect(first('sauce')).toEqual(expect.arrayContaining(['fdc-170172', 'fdc-174277']));
    // Coriander leaves are strewn over the dish, not "another vegetable".
    expect(first('finish')).toContain('fdc-169997');
  });

  test('a role nothing fits is left out', () => {
    const some = rows.filter((r) => offerRoleOf(r.ingredient, lookup) !== 'protein');
    expect(partsOf(some, false, lookup).map((p) => p.part)).not.toContain('protein');
    expect(partsOf([], false, lookup)).toEqual([]);
  });
});

test('all in one list: the sections by fit, as before (control)', () => {
  const parts = partsOf(rows, true, lookup);
  expect(parts.map((p) => p.part)).toEqual([...SECTIONS]);
  expect(parts.map((p) => p.rows)).toEqual(sectionsOf(rows).map((s) => s.rows));
});

test('on opening a role shows fewer rows than a section, and only what fits little is folded', () => {
  const counts = freshCounts();
  for (const role of OFFER_ROLES) expect(counts[role]).toBe(ROLE_ROWS);
  for (const section of SECTIONS) expect(counts[section]).toBe(SECTION_ROWS);
  expect([...freshClosed()]).toEqual(['rest']);
});

test('the headings: the role; "Everything else" only by fit, as "Something else" is a role', () => {
  expect(partHeading('spice', false, stringsEn)).toBe('A spice or aromatic');
  expect(partHeading('strong', true, stringsEn)).toBe('Strong fit');
  expect(partHeading('rest', true, stringsEn)).toBe('Everything else');
  expect(partHeading('rest', false, stringsEn)).toBe('Little fit or no data');
  for (const t of [stringsEn, stringsDe]) {
    const headings = partsOf(rows, false, lookup).map((p) => partHeading(p.part, false, t));
    expect(new Set(headings).size).toBe(headings.length);
  }
});

test('a row says its fit in words, but never that it fits little', () => {
  const word = (band: CookingRow['band']) => fitWord({ ...must(rows[0]), band }, stringsEn.cooking);
  expect(['strong', 'some', 'maybe'].map((b) => word(b as CookingRow['band']))).toEqual([
    'Strong fit',
    'Good fit',
    'Might work',
  ]);
  expect(word('little')).toBeUndefined();
  expect(word('none')).toBeUndefined();
});

describe('the kept choice', () => {
  test('is read as written; anything unreadable is by role', () => {
    const kept = new Map<string, string>();
    const store = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    };
    expect(readCookingList(store)).toEqual({ oneList: false });
    expect(writeCookingList(store, { oneList: true })).toBe(true);
    expect(kept.has(COOKING_LIST_KEY)).toBe(true);
    expect(readCookingList(store)).toEqual({ oneList: true });
    for (const odd of [undefined, null, '', '{no', '3', '[]', '{"oneList":"yes"}'])
      expect(parseCookingList(odd)).toEqual({ oneList: false });
  });

  test('without a storage, or with one that throws, it is by role and nothing breaks', () => {
    const broken = {
      getItem: () => {
        throw new Error('no storage');
      },
      setItem: () => {
        throw new Error('no storage');
      },
    };
    for (const store of [null, broken]) {
      expect(readCookingList(store)).toEqual({ oneList: false });
      expect(writeCookingList(store, { oneList: true })).toBe(false);
    }
  });
});

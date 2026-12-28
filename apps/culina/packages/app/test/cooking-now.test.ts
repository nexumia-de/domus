// "Cooking now": the pan draft, the slots of "Save as dish", the offered ingredients under
// "Without meat and fish" (with the control without it), the ranking and the search on the shipped
// files. What a cook tastes is not tested: the expectations on real ingredients pin what the rule
// gave on the data fetched on 2026-11-23, so that a change of rule or data shows.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { readCatalogue } from '../src/catalogue/load';
import { belowOf } from '../src/characters/classes';
import {
  PAN_FORMAT,
  panDraft,
  readPan,
  withAdded,
  withoutId,
  withRestored,
  withUndone,
} from '../src/cooking/pan';
import { slotsFromPan } from '../src/cooking/slots';
import {
  PAGE,
  offeredIngredients,
  onePerEntity,
  onePerFamily,
  rankPan,
  searchRows,
} from '../src/cooking/view';
import { SECTIONS, listedRows, sectionOf, sectionsOf } from '../src/cooking/sections';
import { AFFINITIES } from '../src/pairing/affinity';
import { preparePairings, readLinks, readPairings } from '../src/pairing/load';
import { namesBetter } from '../src/pairing/view';
import { displayName } from '../src/shared/names';

const read = (p: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8'));
const catalogue = readCatalogue(read('../data/ingredient-catalogue.json')) ?? [];
const byId = new Map(catalogue.map((r) => [r.id, r]));
const below = belowOf(catalogue);
const lookup = (id: string) => byId.get(id);
const data = readPairings(read('../data/flavour-pairings.json'));
const links = readLinks(read('../data/flavour-links.json'));
if (!data || !links) throw new Error('the shipped pairing files cannot be read');
const loaded = preparePairings(data, links);
const names = {
  parentOf: (id: string) => byId.get(id)?.parentId,
  nameOf: (id: string) => {
    const record = byId.get(id);
    return record === undefined ? id : displayName(record, 'en');
  },
};

const CARROT = 'fdc-170393';
const MUSHROOMS = 'fdc-group-mushrooms';
const ONION = 'fdc-170000';
const COCONUT_OIL = 'fdc-171412';
const GINGER = 'fdc-169231';
const CHICKEN = 'fdc-171077';
const SALMON = 'fdc-173686';
// The owner's pan of 2026-11-27: carrots, mushrooms and onions fried in coconut oil.
const pan = [CARROT, MUSHROOMS, ONION, COCONUT_OIL].map((ingredient) => ({
  ingredient,
  name: names.nameOf(ingredient),
}));

describe('the pan draft', () => {
  test('reads what it wrote, each ingredient once', () => {
    expect(readPan(panDraft(['a', 'b']))).toEqual(['a', 'b']);
    expect(readPan({ format: PAN_FORMAT, ids: ['a', 'a', '', 7, 'b'] })).toEqual(['a', 'b']);
  });

  test('anything that is not a draft is an empty pan', () => {
    for (const value of [undefined, null, 'a', 3, [], {}, { format: 'x', ids: ['a'] }])
      expect(readPan(value)).toEqual([]);
    expect(readPan({ format: PAN_FORMAT, ids: 'a' })).toEqual([]);
  });

  test('add keeps the order and never twice; remove and Undo put it back in its place', () => {
    expect(withAdded(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
    expect(withAdded(['a', 'b'], 'a')).toEqual(['a', 'b']);
    expect(withoutId(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
    expect(withRestored(['a', 'c'], 'b', 1)).toEqual(['a', 'b', 'c']);
    expect(withRestored(['a'], 'b', 5)).toEqual(['a', 'b']);
    expect(withRestored(['a', 'b'], 'b', 0)).toEqual(['a', 'b']);
  });

  test('Undo of Start over brings the pan back and keeps what was ticked since', () => {
    expect(withUndone(['a', 'b'], [])).toEqual(['a', 'b']);
    expect(withUndone(['a', 'b'], ['c'])).toEqual(['a', 'b', 'c']);
    expect(withUndone(['a', 'b'], ['b', 'c'])).toEqual(['a', 'b', 'c']);
  });
});

describe('Save as dish', () => {
  test('one slot per ingredient, no amount, the open roles first and garnish after them', () => {
    const slots = slotsFromPan(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    expect(slots.map((s) => s.role)).toEqual([
      'main',
      'sauce',
      'crunch',
      'acid',
      'garnish',
      'garnish',
      'garnish',
    ]);
    expect(slots[0]?.ref).toEqual({ kind: 'ingredient', id: 'a' });
    expect(slotsFromPan([])).toEqual([]);
  });
});

describe('what is offered', () => {
  const lang = 'en';
  test('without the filter every ingredient is offered, by name', () => {
    const offered = offeredIngredients(catalogue, false, lookup, below, lang);
    expect(offered.records).toHaveLength(catalogue.length);
    expect(offered.meatOrFish + offered.unknown).toBe(0);
    const ids = offered.records.map((r) => r.id);
    expect(ids).toContain(CHICKEN);
    expect(ids).toContain(SALMON);
    const labels = offered.records.map((r) => displayName(r, lang));
    expect(labels).toEqual(
      [...labels].sort((a, b) => a.localeCompare(b, lang, { sensitivity: 'base' })),
    );
  });

  test('with "Without meat and fish" no meat or fish is offered, and what cannot be told is counted', () => {
    const offered = offeredIngredients(catalogue, true, lookup, below, lang);
    const ids = new Set(offered.records.map((r) => r.id));
    for (const gone of [CHICKEN, SALMON, 'fdc-group-chicken']) expect(ids.has(gone)).toBe(false);
    for (const kept of [CARROT, GINGER, MUSHROOMS, ONION, COCONUT_OIL])
      expect(ids.has(kept)).toBe(true);
    expect(offered.meatOrFish).toBeGreaterThan(50);
    expect(offered.unknown).toBeGreaterThan(0);
    expect(offered.records.length + offered.meatOrFish + offered.unknown).toBe(catalogue.length);
  });

  test('an ingredient nobody knows is left out under the filter, kept without it', () => {
    const own = { id: 'own-x', name: 'Made up' } as (typeof catalogue)[number];
    expect(offeredIngredients([own], true, lookup, below, lang).unknown).toBe(1);
    expect(offeredIngredients([own], false, lookup, below, lang).records).toEqual([own]);
  });
});

describe('the ranking of the owner’s pan', () => {
  const offered = offeredIngredients(catalogue, false, lookup, below, 'en').records;
  const ranking = rankPan(pan, offered, loaded, names, AFFINITIES);

  test('the data knows the pan; the pan itself is not offered again', () => {
    expect(ranking.known).toBe(true);
    const ids = ranking.rows.map((r) => r.ingredient);
    for (const id of [CARROT, MUSHROOMS, ONION, COCONUT_OIL]) expect(ids).not.toContain(id);
  });

  test('ranked bands come first, the ingredients without data last', () => {
    const bands = ranking.rows.map((r) => r.band);
    const firstNone = bands.indexOf('none');
    expect(firstNone).toBeGreaterThan(0);
    expect(bands.slice(firstNone).every((b) => b === 'none')).toBe(true);
    expect(bands.slice(0, firstNone).every((b) => b !== 'none')).toBe(true);
    expect(new Set(bands.slice(0, firstNone))).toContain('strong');
  });

  // Changed on purpose with the curated affinities: strong and some are the project's own table
  // (`proven`), the flavour data only gives "might work" and below.
  test('a strong or some fit names what in the pan cooks combine it with', () => {
    const fits = ranking.rows.filter((r) => r.band === 'strong' || r.band === 'some');
    expect(fits.length).toBeGreaterThan(0);
    for (const row of fits) {
      expect(row.proven.length).toBeGreaterThan(0);
      for (const name of row.proven) expect(pan.map((p) => p.name)).toContain(name);
    }
    for (const row of ranking.rows.filter((r) => r.band === 'maybe'))
      expect(row.proven).toEqual([]);
  });

  test('the pan of coconut oil, onions, carrots and mushrooms: what a cook would add, not milk or oranges', () => {
    // As the screen lists it: one row per family and entity; the first eight of a band show.
    const listed = onePerEntity(
      onePerFamily(ranking.rows, names.parentOf),
      loaded,
      names.parentOf,
      () => false,
    );
    const visible = listed
      .filter((r) => r.band === 'strong')
      .slice(0, 8)
      .map((r) => r.ingredient);
    for (const id of [
      'fdc-169230', // garlic
      'fdc-174277', // soy sauce
      'fdc-group-peppers-hot-chili',
      'fdc-170172', // coconut milk
      'fdc-169997', // coriander leaves
      'fdc-167747', // lemon juice
    ])
      expect(visible, id).toContain(id);
    // Ginger was among the first eight; the affinity lists without a group and its member moved it
    // to the ninth place behind thyme (changed on purpose): it is still a strong fit.
    expect(listed.find((r) => r.ingredient === GINGER)?.band).toBe('strong');
    // Milk and oranges share flavour compounds with the pan; no cook would call that a fit.
    for (const id of ['fdc-group-milk', 'fdc-group-oranges']) {
      const row = ranking.rows.find((r) => r.ingredient === id);
      expect(['strong', 'some'], id).not.toContain(row?.band);
      expect(
        listed.filter((r) => r.band === 'strong' || r.band === 'some').map((r) => r.ingredient),
        id,
      ).not.toContain(id);
    }
    expect(ranking.rows[0]?.band).toBe('strong');
  });

  test('the flavour data alone is never a strong or good fit', () => {
    const withoutTable = rankPan(pan, offered, loaded, names, new Map());
    expect(withoutTable.rows.some((r) => r.band === 'strong' || r.band === 'some')).toBe(false);
    expect(withoutTable.rows.some((r) => r.band === 'maybe')).toBe(true);
  });

  test('ginger has a band and a reason', () => {
    const row = ranking.rows.find((r) => r.ingredient === GINGER);
    expect(row?.band).not.toBe('none');
    expect(row?.with.length).toBeGreaterThan(0);
  });

  test('an empty pan ranks nothing: every row is without data', () => {
    const result = rankPan([], offered, loaded, names, AFFINITIES);
    expect(result.known).toBe(false);
    expect(result.rows.every((r) => r.band === 'none')).toBe(true);
    expect(result.rows).toHaveLength(offered.length);
  });

  // Changed on purpose: the cook's table does not need the flavour data, so a failed load still ranks.
  test('data that did not load still ranks by the cook table; the rest has no band', () => {
    const result = rankPan(pan, offered, undefined, names, AFFINITIES);
    expect(result.known).toBe(true);
    const bands = new Set(result.rows.map((r) => r.band));
    expect([...bands].sort()).toEqual(['none', 'some', 'strong']);
    expect(result.rows.some((r) => r.ingredient === GINGER && r.band !== 'none')).toBe(true);
  });

  test('data that did not load leaves out what the pan holds as the ranking does: a group’s members too', () => {
    const members = offered.filter((r) => r.parentId === MUSHROOMS).map((r) => r.id);
    expect(members.length).toBeGreaterThan(0);
    const ranked = new Set(ranking.rows.map((r) => r.ingredient));
    const fallback = rankPan(pan, offered, undefined, names, AFFINITIES).rows.map(
      (r) => r.ingredient,
    );
    for (const id of [...members, CARROT, MUSHROOMS]) {
      expect(ranked.has(id)).toBe(false);
      expect(fallback).not.toContain(id);
    }
    expect(new Set(fallback)).toEqual(ranked);
  });

  test('a pan the data does not know ranks nothing', () => {
    const result = rankPan(
      [{ ingredient: 'own-x', name: 'Made up' }],
      offered,
      loaded,
      names,
      AFFINITIES,
    );
    expect(result.known).toBe(false);
    expect(result.rows.every((r) => r.band === 'none')).toBe(true);
  });

  test('under the filter the ranking holds no meat or fish; the control has it', () => {
    const control = rankPan(pan, offered, loaded, names, AFFINITIES).rows.map((r) => r.ingredient);
    expect(control).toContain(CHICKEN);
    const kept = offeredIngredients(catalogue, true, lookup, below, 'en').records;
    const filtered = rankPan(pan, kept, loaded, names, AFFINITIES).rows.map((r) => r.ingredient);
    expect(filtered).not.toContain(CHICKEN);
    expect(filtered).not.toContain(SALMON);
    expect(filtered).toContain(GINGER);
  });

  test('the list is longer than one page, so it is paged', () => {
    expect(ranking.rows.length).toBeGreaterThan(PAGE);
  });
});

describe('one row per flavour entity', () => {
  const offered = offeredIngredients(catalogue, false, lookup, below, 'en').records;
  const ranking = rankPan(pan, offered, loaded, names, AFFINITIES);
  const none = () => false;
  // As the screen does it: the groups of the cook's table first, then one row per entity. Changed on
  // purpose: a row the cook's table pairs with the pan is kept whatever entity it shares.
  const once = onePerEntity(
    onePerFamily(ranking.rows, names.parentOf),
    loaded,
    names.parentOf,
    none,
  );

  test('the kinds of milk fill the list no more: each entity has one row, the group first', () => {
    expect(
      ranking.rows.filter((r) => /^milk\b/i.test(names.nameOf(r.ingredient))).length,
    ).toBeGreaterThan(10);
    expect(once.length).toBeLessThan(ranking.rows.length / 2);
    const entities = once.flatMap((r) => {
      const entity = r.proven.length > 0 ? undefined : loaded.links.get(r.ingredient);
      return entity === undefined ? [] : [entity];
    });
    expect(new Set(entities).size).toBe(entities.length);
    // The row that stays names its entity best of those the list had.
    for (const row of once) {
      const entity = loaded.links.get(row.ingredient);
      if (entity === undefined || row.proven.length > 0) continue;
      const rivals = ranking.rows.filter(
        (r) => r.proven.length === 0 && loaded.links.get(r.ingredient) === entity,
      );
      expect(rivals.every((r) => r === row || !namesBetter(r.ingredient, row.ingredient))).toBe(
        true,
      );
    }
  });

  test('the order of the rest is kept, and the rows without data stay as they are', () => {
    const ids = once.map((r) => r.ingredient);
    expect(ids).toEqual(ranking.rows.map((r) => r.ingredient).filter((id) => ids.includes(id)));
    const noData = (rows: readonly { band: string }[]) => rows.filter((r) => r.band === 'none');
    expect(noData(once).length).toBeGreaterThan(0);
  });

  test('a search still finds a single kind, and the cook’s own ingredients stay', () => {
    const found = searchRows(ranking.rows, lookup, 'buttermilk', 'en');
    expect(found.length).toBeGreaterThan(1);
    const own = onePerEntity(ranking.rows, loaded, names.parentOf, () => true);
    expect(own).toHaveLength(ranking.rows.length);
  });

  test('without loaded data nothing is folded', () => {
    expect(onePerEntity(ranking.rows, undefined, names.parentOf, none)).toHaveLength(
      ranking.rows.length,
    );
  });
});

describe('the search over every name', () => {
  const offered = offeredIngredients(catalogue, false, lookup, below, 'de').records;
  const ranking = rankPan(
    [{ ingredient: CARROT, name: 'Karotten' }],
    offered,
    loaded,
    names,
    AFFINITIES,
  );

  test('an empty text keeps every row', () => {
    expect(searchRows(ranking.rows, lookup, '  ', 'de')).toHaveLength(ranking.rows.length);
  });

  test('finds by the English and the German name and keeps the band and the reason', () => {
    for (const text of ['ginger', 'Ingwer', 'ingwer']) {
      const rows = searchRows(ranking.rows, lookup, text, 'de');
      const row = rows.find((r) => r.ingredient === GINGER);
      expect(row, text).toBeDefined();
      expect(row?.band).toBe(ranking.rows.find((r) => r.ingredient === GINGER)?.band);
    }
  });

  test('says the name it was found through when that is not the shown one', () => {
    const find = (text: string, lang: 'en' | 'de') =>
      searchRows(ranking.rows, lookup, text, lang).find((r) => r.ingredient === GINGER);
    // In English "Ingwer" is found through the German name; "ginger" matches the English one.
    expect(find('ingwer', 'en')?.alias).toBe('Ingwer, frisch');
    expect(find('ginger', 'en')?.alias).toBeUndefined();
    // In German the shown name is the German one, which "ingwer" matches.
    expect(find('ingwer', 'de')?.alias).toBeUndefined();
  });

  test('a text no name contains finds nothing', () => {
    expect(searchRows(ranking.rows, lookup, 'zzzz', 'de')).toEqual([]);
  });
});

describe('the list as every shell lays it out (cooking/sections.ts)', () => {
  const offered = offeredIngredients(catalogue, false, lookup, below, 'en').records;
  const ranking = rankPan(pan, offered, loaded, names, AFFINITIES);
  const context = {
    recordOf: lookup,
    loaded,
    parentOf: names.parentOf,
    isOwn: () => false,
    lang: 'en' as const,
  };

  test('ranked and not searched: one row per family and per entity, said as grouped', () => {
    const listed = listedRows(ranking, '', context);
    expect(listed.rows).toEqual(
      onePerEntity(onePerFamily(ranking.rows, names.parentOf), loaded, names.parentOf, () => false),
    );
    expect(listed.grouped).toBe(true);
    expect(listed.rows.length).toBeLessThan(ranking.rows.length);
  });

  test('a search keeps every row whose name matches, and is not said as grouped', () => {
    const listed = listedRows(ranking, 'ginger', context);
    expect(listed.rows).toEqual(searchRows(ranking.rows, lookup, 'ginger', 'en'));
    expect(listed.rows.some((row) => row.ingredient === GINGER)).toBe(true);
    expect(listed.grouped).toBe(false);
  });

  test('not ranked (an empty pan): no row, not the catalogue by name; a search finds in it', () => {
    const empty = rankPan([], offered, loaded, names, AFFINITIES);
    const listed = listedRows(empty, '', context);
    expect(listed.rows).toEqual([]);
    expect(listed.grouped).toBe(false);
    expect(listedRows(empty, 'ginger', context).rows.map((r) => r.ingredient)).toContain(GINGER);
  });

  test('the sections: little and none stand together under the rest, in order, none empty', () => {
    expect(sectionOf('strong')).toBe('strong');
    expect(sectionOf('little')).toBe('rest');
    expect(sectionOf('none')).toBe('rest');
    const sections = sectionsOf(listedRows(ranking, '', context).rows);
    expect(sections.map((s) => s.section)).toEqual(
      SECTIONS.filter((section) => sections.some((s) => s.section === section)),
    );
    for (const { section, rows } of sections) {
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) expect(sectionOf(row.band)).toBe(section);
    }
    expect(sections[0]?.section).toBe('strong');
  });
});

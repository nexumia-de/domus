// "Goes with" and "Cooking now" of the native app on the shipped files (the catalogue and the
// pairing data as `build.mjs` compiles them in): the pan kept in the preferences file as the web
// app's draft, the ranking before and after the flavour data is read, the search, "Without meat
// and fish" with a control, when to add, what the pan may still need, and a damaged data file.
// Proves what the pages are handed, nothing of the pages: they are seen in `npm run interact`.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
  AFFINITIES,
  COOKING_LIST_KEY,
  displayName,
  goesWith,
  preparePairings,
  readCatalogue,
  readLinks,
  readPairings,
  stringsEn,
  type IngredientRecord,
} from '@culina/app/core';
import { PAN_PREF, createCookingNow } from '../src/cooking-now';
import { createFlavour } from '../src/flavour';

const file = (name: string): string =>
  readFileSync(fileURLToPath(import.meta.resolve(`@culina/app/${name}`)), 'utf8');
const PAIRINGS = file('flavour-pairings.json');
const LINKS = file('flavour-links.json');
const entries = readCatalogue(JSON.parse(file('catalogue.json'))) ?? [];
const catalogue: ReadonlyMap<string, IngredientRecord> = new Map(entries.map((e) => [e.id, e]));
const nameOf = (id: string): string => {
  const entry = catalogue.get(id);
  return entry === undefined ? id : displayName(entry, 'en');
};

const CARROT = 'fdc-170393';
const ONION = 'fdc-170000';
const MUSHROOMS = 'fdc-group-mushrooms';
const COCONUT_OIL = 'fdc-171412';
const CHICKEN = 'fdc-171077';
const GINGER = 'fdc-169231';

const prefsFile = (start: Record<string, string> = {}) => {
  const kept = new Map(Object.entries(start));
  return {
    kept,
    get: (key: string) => kept.get(key) ?? null,
    set: (key: string, value: string) => (kept.set(key, value), true),
  };
};

const make = (
  options: { meatFree?: boolean; pairings?: string; prefs?: ReturnType<typeof prefsFile> } = {},
) => {
  const flavour = createFlavour({
    pairings: options.pairings ?? PAIRINGS,
    links: LINKS,
    catalogue: () => catalogue,
    nameOf,
  });
  const prefs = options.prefs ?? prefsFile();
  const now = createCookingNow({
    catalogue: () => catalogue,
    flavour,
    lang: 'en',
    stages: stringsEn.stages,
    prefs,
    meatFree: () => options.meatFree === true,
    stock: () => [],
  });
  return { flavour, prefs, now };
};

describe('the pan', () => {
  test('is kept in the preferences file as the web app’s draft, never as stock', () => {
    const { now, prefs } = make();
    now.add(CARROT);
    now.add(ONION);
    now.add(CARROT);
    expect(now.pan()).toEqual([CARROT, ONION]);
    expect(JSON.parse(prefs.kept.get(PAN_PREF) ?? '')).toEqual({
      format: 'culina-cooking-now',
      ids: [CARROT, ONION],
    });
    // Another start reads the same pan.
    expect(make({ prefs }).now.pan()).toEqual([CARROT, ONION]);
  });

  test('a removed ingredient comes back at its place; Start over comes back with what was added since', () => {
    const { now } = make();
    for (const id of [CARROT, ONION, MUSHROOMS]) now.add(id);
    const at = now.remove(ONION);
    expect(now.pan()).toEqual([CARROT, MUSHROOMS]);
    now.restore(ONION, at);
    expect(now.pan()).toEqual([CARROT, ONION, MUSHROOMS]);
    const before = now.startOver();
    expect(now.pan()).toEqual([]);
    now.add(GINGER);
    now.undoStartOver(before);
    expect(now.pan()).toEqual([CARROT, ONION, MUSHROOMS, GINGER]);
  });

  test('a damaged value or an id the catalogue lacks is no pan, not an error', () => {
    expect(make({ prefs: prefsFile({ [PAN_PREF]: '{not json' }) }).now.pan()).toEqual([]);
    const odd = prefsFile({
      [PAN_PREF]: JSON.stringify({ format: 'culina-cooking-now', ids: ['nobody-knows', ONION] }),
    });
    expect(make({ prefs: odd }).now.pan()).toEqual([ONION]);
  });

  test('stands in the order it goes into the pan: the fat first, then the onions', () => {
    const { now } = make();
    for (const id of [CARROT, ONION, COCONUT_OIL]) now.add(id);
    expect(now.view('', 'cooking').pan.map((line) => line.id)).toEqual([
      COCONUT_OIL,
      ONION,
      CARROT,
    ]);
  });
});

describe('what fits', () => {
  test('with an empty pan no list, but the common foods; nothing ranked, nothing to need', () => {
    const { now } = make();
    for (const phase of ['have', 'cooking'] as const) {
      const view = now.view('', phase);
      expect(view.note).toBeUndefined();
      expect(view.ranked).toBe(false);
      expect(view.needs).toBeUndefined();
      expect(view.rows).toEqual([]);
      expect(view.starters.length).toBeGreaterThanOrEqual(12);
      expect(view.starters.map((s) => s.name)).toContain('Chicken');
    }
    now.add('fdc-group-chicken');
    expect(now.view('', 'have').starters.map((s) => s.name)).not.toContain('Chicken');
  });

  test('"What I have" keeps the order ticked and says nothing of what a pan needs; "Cooking now" does', () => {
    const { now } = make();
    for (const id of [CARROT, ONION, COCONUT_OIL]) now.add(id);
    const have = now.view('', 'have');
    expect(have.pan.map((line) => line.id)).toEqual([CARROT, ONION, COCONUT_OIL]);
    expect(have.needs).toBeUndefined();
    const cooking = now.view('', 'cooking');
    expect(cooking.pan.map((line) => line.id)).toEqual([COCONUT_OIL, ONION, CARROT]);
    expect(cooking.needs).toBeDefined();
    expect(cooking.rows).toEqual(have.rows);
  });

  test('a search is one list, not sections, with the food itself first', () => {
    const { now } = make();
    now.add(CARROT);
    const found = now.view('potato', 'have');
    expect(found.ranked).toBe(false);
    expect(found.rows[0]?.name).toBe('Potatoes');
  });

  test('before the flavour data is read the kitchen table ranks alone; after it, the same as the web app’s goesWith bands', () => {
    const { now, flavour } = make();
    now.add(CARROT);
    now.add(ONION);
    const early = now.view('', 'cooking');
    expect(early.note).toBe('loading');
    expect(early.ranked).toBe(true);
    expect(early.rows[0]?.band).toBe('strong');
    expect(flavour.loaded()).toBeDefined();
    const late = now.view('', 'cooking');
    expect(late.note).toBeUndefined();
    expect(late.rows.some((row) => row.band === 'maybe')).toBe(true);
    expect(early.rows.some((row) => row.band === 'maybe')).toBe(false);
    // Nothing in the pan is offered, and a strong fit names what in the pan it goes with.
    expect(late.rows.some((row) => row.ingredient === CARROT || row.ingredient === ONION)).toBe(
      false,
    );
    expect(late.rows[0]?.proven.length).toBeGreaterThan(0);
    expect(late.grouped).toBe(true);
  });

  test('a search narrows the ranked list and keeps each row’s band', () => {
    const { now, flavour } = make();
    now.add(CARROT);
    flavour.loaded();
    const all = now.view('', 'cooking');
    const found = now.view('ginger', 'cooking');
    expect(found.rows.map((row) => row.ingredient)).toContain(GINGER);
    expect(found.grouped).toBe(false);
    const ginger = found.rows.find((row) => row.ingredient === GINGER);
    const ranked = all.rows.find((row) => row.ingredient === GINGER);
    if (ranked !== undefined) expect(ginger?.band).toBe(ranked.band);
    expect(now.view('qqqqzzzz', 'cooking').rows).toEqual([]);
  });

  test('"Without meat and fish" offers no meat and says how many cannot be told; the control offers chicken', () => {
    const on = make({ meatFree: true }).now;
    const off = make().now;
    for (const now of [on, off]) now.add(CARROT);
    const without = on.view('chicken', 'cooking');
    expect(without.rows.map((row) => row.ingredient)).not.toContain(CHICKEN);
    expect(without.meatFree?.unknown).toBeGreaterThan(0);
    const control = off.view('chicken', 'cooking');
    expect(control.rows.map((row) => row.ingredient)).toContain(CHICKEN);
    expect(control.meatFree).toBeUndefined();
  });

  test('a catalogue read after the page was first asked is ranked, not the empty one of before', () => {
    // The session's catalogue is empty until `open` resolves; Cook can be shown before that.
    let shown: ReadonlyMap<string, IngredientRecord> = new Map();
    const flavour = createFlavour({
      pairings: PAIRINGS,
      links: LINKS,
      catalogue: () => shown,
      nameOf,
    });
    const now = createCookingNow({
      catalogue: () => shown,
      flavour,
      lang: 'en',
      stages: stringsEn.stages,
      prefs: prefsFile(),
      meatFree: () => false,
      stock: () => [],
    });
    expect(now.view('carrot', 'cooking').rows).toEqual([]);
    shown = catalogue;
    expect(now.view('carrot', 'cooking').rows.length).toBeGreaterThan(0);
  });

  test('a damaged pairing file says so; the kitchen table still ranks', () => {
    const { now, flavour } = make({ pairings: '{"format":"other"}' });
    now.add(CARROT);
    expect(flavour.loaded()).toBeUndefined();
    const view = now.view('', 'cooking');
    expect(view.note).toBe('not-loaded');
    expect(view.rows[0]?.band).toBe('strong');
  });
});

describe('how what fits is grouped', () => {
  test('by role as the web app does; the switch gives one list by fit, kept in the preferences file', () => {
    const { now, flavour, prefs } = make();
    for (const id of [CARROT, MUSHROOMS, ONION, COCONUT_OIL]) now.add(id);
    flavour.loaded();
    const { rows } = now.view('', 'cooking');
    expect(now.oneList()).toBe(false);
    expect(now.parts(rows).map((p) => p.part)).toEqual([
      'vegetable',
      'protein',
      'spice',
      'sauce',
      'finish',
      'other',
      'rest',
    ]);
    now.setOneList(true);
    expect(JSON.parse(prefs.kept.get(COOKING_LIST_KEY) ?? '')).toEqual({ oneList: true });
    expect(now.parts(rows).map((p) => p.part)).toEqual(['strong', 'some', 'maybe', 'rest']);
    // Another start reads the same choice; a damaged value is by role.
    expect(make({ prefs }).now.oneList()).toBe(true);
    expect(make({ prefs: prefsFile({ [COOKING_LIST_KEY]: '{no' }) }).now.oneList()).toBe(false);
  });
});

describe('when to add and what it may still need', () => {
  test('an onion goes in at the start; an ingredient the table has no stage for says nothing', () => {
    const { now } = make();
    expect(now.stageOf(ONION)?.text).toBe(stringsEn.stages.words.aromatics);
    expect(now.stageOf('fdc-group-nothing-here')).toBeUndefined();
  });

  test('the owner’s pan may still need something sour; with the filter no offer is meat', () => {
    const { now } = make({ meatFree: true });
    for (const id of [CARROT, MUSHROOMS, ONION, COCONUT_OIL]) now.add(id);
    const needs = now.view('', 'cooking').needs;
    expect(needs?.needs.map((need) => need.effect)).toContain('sour');
    expect(needs?.needs.flatMap((need) => need.offers.map((o) => o.ingredient))).not.toContain(
      CHICKEN,
    );
  });
});

test('"Goes with" of a dish is the web app’s goesWith on the lines with an ingredient', () => {
  const { flavour } = make();
  const lines = [
    { ingredient: CARROT, name: 'Carrots' },
    { name: 'A sauce of the dish' },
    { ingredient: ONION, name: 'Onions' },
  ];
  const data = readPairings(JSON.parse(PAIRINGS));
  const links = readLinks(JSON.parse(LINKS));
  if (data === undefined || links === undefined) throw new Error('the shipped files');
  const expected = goesWith(
    [
      { ingredient: CARROT, name: 'Carrots' },
      { ingredient: ONION, name: 'Onions' },
    ],
    AFFINITIES,
    preparePairings(data, links),
    { parentOf: (id) => catalogue.get(id)?.parentId, nameOf },
  );
  const found = flavour.goesWith(lines);
  expect(found).toEqual(expected);
  expect(found.proven.length).toBeGreaterThan(0);
  expect(found.proven[0]?.with).toEqual(expect.arrayContaining(['Carrots']));
});

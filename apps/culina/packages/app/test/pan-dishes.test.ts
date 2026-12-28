// "What it can become" (issue 38, src/dishes/pan-dishes.ts): the dishes the finder allows with the
// pan and the staples as the whole stock, on the real shipped files and the real catalogue (fetched
// through a stubbed `fetch`). Not proved: a browser (e2e/cooking-become.mjs), a notebook read from a
// storage (the source is built by hand), the native app (packages/linux/test/can-become.test.ts).
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { classicReport, lackingItems } from '@culina/engine';
import { dishEntriesByKey } from '../src/browse/entries';
import type { DishEntry } from '../src/browse/entry';
import { resetCatalogue } from '../src/catalogue/load';
import { asChosen, resetChoices } from '../src/classics/choices';
import { classicOf, loadContent, resetContent } from '../src/classics/content';
import { loadNames } from '../src/classics/names';
import { classicsWithin } from '../src/cook/classic-finder';
import { classicLookup, classicRow } from '../src/cook/classic-rows';
import { shippedNow } from '../src/cook/entries';
import type { CookSource } from '../src/cook/input';
import { lookupOf } from '../src/cook/lookup';
import {
  MAX_LACKING,
  MAX_LACKING_TOGETHER,
  STEP,
  finished,
  panDishesOf,
  panDishesSteps,
  panStock,
  type PanDish,
  type PanDishesInput,
} from '../src/dishes/pan-dishes';
import { lacksLine } from '../src/dishes/lacks-line';
import { filled, otherFillings } from '../src/dishes/fillings';
import { applyFillings, framesNow } from '../src/dishes/without-shopping';
import { listStock } from '../src/notebook';
import { reset } from '../src/notebook/state';
import type { DishRecord, StockRecord } from '../src/records';
import { becomeNow } from '../src/screens/cook/can-become';
import { becomeShown } from '../src/screens/cook/cooking-become';
import { STARTERS } from '../src/cooking/starters';
import { STAPLES } from '../src/stock/staples';
import { shippedContent } from '../make-classics.mjs';
import { must } from './must';

const TODAY = '2026-12-22';
const CARROT = 'fdc-170393';
const MUSHROOMS = 'fdc-group-mushrooms';
const ONION = 'fdc-170000';
const COCONUT_OIL = 'fdc-171412';
const RICE = 'fdc-group-rice';
const CUCUMBER = 'fdc-169225';
const TOMATO = 'fdc-170457';
const CHICKEN = 'fdc-group-chicken';
const CAULIFLOWER = 'fdc-169986';
const BARLEY = 'fdc-170284';
const BREADCRUMBS = 'fdc-174928';
const SALMON = 'fdc-173686';
const PRESELECTION = STAPLES.map((s) => s.id);
/** The owner's pan of 2026-11-27 (carrots, mushrooms and onions in coconut oil), with rice. */
const OWNERS_PAN = [CARROT, MUSHROOMS, ONION, COCONUT_OIL, RICE];

const catalogueFile = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../data/ingredient-catalogue.json', import.meta.url)),
    'utf8',
  ),
) as unknown;

beforeAll(async () => {
  reset();
  resetContent();
  resetCatalogue();
  const content = shippedContent();
  await loadContent(() => Promise.resolve({ ok: true, json: () => Promise.resolve(content) }));
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(catalogueFile) })),
  );
  await loadNames();
});
afterEach(() => resetChoices());
afterAll(() => {
  reset();
  resetContent();
  resetCatalogue();
  vi.unstubAllGlobals();
});

const EMPTY: CookSource = { ingredients: [], components: [], dishes: [], stock: [] };

interface Over {
  staples?: readonly string[];
  meatFree?: boolean;
  source?: CookSource;
  entries?: ReadonlyMap<string, DishEntry>;
}
const inputOf = (pan: readonly string[], over: Over = {}): PanDishesInput => ({
  source: over.source ?? EMPTY,
  pan,
  staples: over.staples ?? PRESELECTION,
  today: TODAY,
  shipped: shippedNow(),
  frames: framesNow(),
  entries: over.entries ?? dishEntriesByKey(),
  meatFree: over.meatFree ?? false,
});
const become = (pan: readonly string[], over: Over = {}): PanDish[] =>
  panDishesOf(inputOf(pan, over), 5);
const ids = (found: readonly PanDish[]): string[] => found.map((d) => d.entry.id);

describe('the stock made in memory', () => {
  test('each pan ingredient once, with no amount; each staple as always there', () => {
    expect(panStock([CARROT, ONION], [ONION, RICE])).toEqual([
      { id: `pan\u0000${CARROT}`, ref: { kind: 'ingredient', id: CARROT } },
      { id: `pan\u0000${ONION}`, ref: { kind: 'ingredient', id: ONION } },
      { id: `staple\u0000${RICE}`, ref: { kind: 'ingredient', id: RICE }, always: true },
    ]);
  });

  test('the notebook’s own stock is not read: a ticked salmon there offers nothing of salmon', () => {
    const stocked: StockRecord = { id: 's1', ref: { kind: 'ingredient', id: SALMON } };
    const source = { ...EMPTY, stock: [stocked] };
    const found = become([CARROT, ONION], { source });
    expect(found.flatMap((d) => d.uses)).not.toContain(SALMON);
    expect(source.stock).toEqual([stocked]);
  });

  test('control: nothing ticked here is written to the stock', () => {
    expect(listStock()).toEqual([]);
    const found = becomeNow(OWNERS_PAN);
    expect(found.length).toBeGreaterThan(0);
    expect(listStock()).toEqual([]);
  });
});

describe('the owner’s pan on the shipped data', () => {
  // What the data really offers (checked 2026-12-22): fried rice with egg, a pea soup, red rice,
  // the fried-egg rice plate and a vegetable stock. Not the rice bowl: each of its 48 fillings
  // lacks at least four lines (salmon or tofu, edamame, cucumber, sake). No shipped dish with
  // mushrooms comes within three lacking lines, so the mushrooms are used by none.
  test('offers what the finder allows, most of the pan used first', () => {
    const found = become(OWNERS_PAN);
    expect(ids(found)).toEqual([
      'dan-chao-fan',
      'potage-pois-verts-maigre',
      'arroz-rojo',
      'fried-egg-rice-plate',
      'gemuesebruehe',
    ]);
    expect(found[0]).toMatchObject({ uses: [ONION, COCONUT_OIL, RICE], lacking: 0, lacks: [] });
    expect(must(found[2]).lacks).toEqual(['Tomatoes']);
    expect(ids(found)).not.toContain('rice-bowl');
    expect(found.flatMap((d) => d.uses)).not.toContain(MUSHROOMS);
  });

  test('ranked by how many ticked ingredients a dish uses, then by fewest lacking lines', () => {
    for (const pan of [OWNERS_PAN, [CARROT, MUSHROOMS, ONION, COCONUT_OIL], [CUCUMBER, TOMATO]]) {
      const found = become(pan);
      for (const [a, b] of found.slice(1).map((d, i) => [must(found[i]), d] as const)) {
        expect(a.uses.length).toBeGreaterThanOrEqual(b.uses.length);
        if (a.uses.length === b.uses.length) expect(a.lacking).toBeLessThanOrEqual(b.lacking);
      }
      for (const d of found) {
        expect(d.uses.length).toBeGreaterThan(0);
        expect(d.lacking).toBeLessThanOrEqual(MAX_LACKING);
        expect(d.uses.every((id) => pan.includes(id))).toBe(true);
      }
    }
  });

  test('without the staples the same pan lacks more, and a dish needing more than three is out', () => {
    const bare = become(OWNERS_PAN, { staples: [] });
    expect(bare.every((d) => d.lacking <= MAX_LACKING)).toBe(true);
    const lacking = (found: PanDish[], id: string) => found.find((d) => d.entry.id === id)?.lacking;
    expect(lacking(bare, 'dan-chao-fan') ?? MAX_LACKING + 1).toBeGreaterThan(
      must(lacking(become(OWNERS_PAN), 'dan-chao-fan')),
    );
  });
});

describe('"I have chicken, cauliflower and rice" (issue 228)', () => {
  test('a dish that uses two of the three comes first, though it lacks more than one that uses the rice', () => {
    const found = become([CHICKEN, CAULIFLOWER, RICE]);
    expect(found[0]?.uses).toEqual([CHICKEN, RICE]);
    expect(must(found[0]).lacking).toBeGreaterThan(MAX_LACKING);
    expect(must(found[0]).lacking).toBeLessThanOrEqual(MAX_LACKING_TOGETHER);
    // Each of the three is used by one of the five; no dish is only the rice.
    expect(new Set(found.flatMap((d) => d.uses))).toEqual(new Set([CHICKEN, CAULIFLOWER, RICE]));
    for (const plain of ['bai-mi-fan', 'gohan', 'khao-suai', 'basmati-chawal'])
      expect(ids(found)).not.toContain(plain);
    // The native app's test has the same list (packages/linux/test/can-become.test.ts).
    expect(ids(becomeNow([CHICKEN, CAULIFLOWER, RICE]))).toEqual([
      'fried-egg-rice-plate',
      'dan-chao-fan',
      'cavolfiore-balsamella',
      'souvlaki-kotopoulo',
      'arroz-rojo',
    ]);
  });

  test('the same with the long-grain rice ticked instead of rice', () => {
    const long = 'fdc-group-rice-white-long-grain-regular';
    expect(become([CHICKEN, CAULIFLOWER, long])[0]?.uses).toEqual([CHICKEN, long]);
  });

  test('chicken, tomatoes and rice: every one of the five uses two, none lacks more than three; "Chicken" counts for the breast a dish names', () => {
    const found = become([CHICKEN, 'fdc-group-tomatoes', RICE]);
    expect(found.map((d) => d.uses.length)).toEqual([2, 2, 2, 2, 2]);
    expect(found.every((d) => d.lacking <= MAX_LACKING)).toBe(true);
    expect(ids(found)).toContain('pollo-deshebrado-en-jitomate');
  });

  test('the food by itself is offered last, after what makes a dish of it', () => {
    const found = ids(panDishesOf(inputOf([RICE]), 50));
    const plain = ['bai-mi-fan', 'gohan', 'khao-suai', 'basmati-chawal'];
    expect(found.slice(-plain.length).sort()).toEqual([...plain].sort());
    expect(found).toContain('risotto-alla-milanese');
  });

  test('one food no dish within three lines uses: the nearest with a longer list, not "nothing"', () => {
    const found = become(['fdc-169291']); // zucchini
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((d) => d.lacking > MAX_LACKING)).toBe(true);
    expect(found.every((d) => d.lacking <= MAX_LACKING_TOGETHER)).toBe(true);
  });

  test('each food offered at the start becomes something', () => {
    expect(STARTERS.filter((s) => become([s.id]).length === 0)).toEqual([]);
  }, 60_000);
});

describe('worked out in steps', () => {
  // The section runs the steps between frames of the page (src/screens/cook/cooking-become.ts),
  // so a tap is drawn before the finder has gone through every dish.
  const steps = (input: PanDishesInput, step?: number): { count: number; found: PanDish[] } => {
    const work = panDishesSteps(input, 50, step);
    let count = 0;
    for (;;) {
      const next = work.next();
      if (next.done === true) return { count, found: next.value };
      count += 1;
    }
  };

  test('one step per STEP shipped dishes or fillings; control: a step of all asks them at once', () => {
    const input = inputOf(OWNERS_PAN);
    const asked =
      shippedNow().classics.length +
      framesNow().flatMap((frame) => otherFillings(frame).filter((f) => filled(frame, f))).length;
    expect(asked).toBeGreaterThan(200);
    const once = steps(input, Infinity).count;
    expect(steps(input).count - once).toBe(Math.ceil(asked / STEP) - 1);
  });

  // One test per pan: each runs the finder over every dish three times, and all pans in one test
  // passed the time limit of a test on a busy runner.
  test.each([
    ['the pan of the issue', OWNERS_PAN],
    ['carrot and onion', [CARROT, ONION]],
    ['tomato, barley and cucumber', [TOMATO, BARLEY, CUCUMBER]],
  ])('the steps give the list of one pass, in its order, for long lists too: %s', (_name, pan) => {
    const input = inputOf(pan);
    const one = steps(input, Infinity).found;
    expect(one.length).toBeGreaterThan(5);
    expect(steps(input).found).toEqual(one);
    expect(finished(panDishesSteps(input, 5))).toEqual(one.slice(0, 5));
  });
});

describe('a frame with a choice of filling', () => {
  test('cucumber, tomato and barley offer the grain salad with barley and a ticked vegetable', () => {
    const salad = must(
      become([CUCUMBER, TOMATO, BARLEY]).find((d) => d.entry.id === 'grain-salad'),
    );
    // The vegetable slot takes one option: barley and cucumber, as shipped, use two of the three.
    expect(salad.uses).toEqual([CUCUMBER, BARLEY]);
    expect(salad.filling).toBeUndefined();
  });

  test('tomato and barley: the salad is offered with the tomato chosen, and the tap chooses it', () => {
    const salad = must(become([TOMATO, BARLEY]).find((d) => d.entry.id === 'grain-salad'));
    expect(salad.uses).toEqual([TOMATO, BARLEY]);
    const filling = must(salad.filling);
    expect([...filling]).toEqual([[1, `vegetable-${TOMATO}`]]);
    const lines = (): string[] =>
      (asChosen(must(classicOf('grain-salad'))).components ?? []).flatMap((c) =>
        c.lines.flatMap((l) => (l.ref?.kind === 'ingredient' ? [l.ref.id] : [])),
      );
    expect(lines()).not.toContain(TOMATO);
    applyFillings(new Map([['grain-salad', filling]]));
    expect(lines()).toContain(TOMATO);
  });
});

describe('what may be offered', () => {
  test('"Without meat and fish": no dish with meat or fish; control: without it, one with', () => {
    const pan = [SALMON, RICE, CUCUMBER];
    const all = become(pan);
    const free = become(pan, { meatFree: true });
    expect(all.flatMap((d) => d.uses)).toContain(SALMON);
    expect(free.flatMap((d) => d.uses)).not.toContain(SALMON);
    const byKey = dishEntriesByKey();
    for (const d of free) {
      if (d.filling === undefined) expect(must(byKey.get(d.entry.key)).meatFree).toBe(true);
      else {
        applyFillings(new Map([[d.entry.id, d.filling]]));
        expect(asChosen(must(classicOf(d.entry.id))).vegetarian).toBe(true);
      }
    }
  });

  test('a dish that may not be offered ("Not for me") is left out', () => {
    const entries = new Map(dishEntriesByKey());
    entries.delete('shipped:dan-chao-fan');
    expect(ids(become(OWNERS_PAN, { entries }))).not.toContain('dan-chao-fan');
  });

  test('an own dish is offered with the shipped ones', () => {
    const mine = {
      id: 'mine',
      name: 'Carrot rice',
      version: { family: 'mine', date: '2026-12-22', change: '' },
      slots: [
        {
          role: 'main',
          ref: { kind: 'ingredient', id: CARROT },
          amount: { value: 200, unit: 'g' },
        },
        { role: 'base', ref: { kind: 'ingredient', id: RICE }, amount: { value: 150, unit: 'g' } },
        { role: 'fat', ref: { kind: 'ingredient', id: COCONUT_OIL } },
        { role: 'aroma', ref: { kind: 'ingredient', id: MUSHROOMS } },
      ],
    } as unknown as DishRecord;
    const entry: DishEntry = {
      key: 'own:mine',
      origin: 'own',
      id: 'mine',
      name: 'Carrot rice',
      href: '#/dishes/mine',
      characters: [],
      complete: true,
      meatFree: true,
    };
    const entries = new Map([...dishEntriesByKey(), [entry.key, entry]]);
    const found = become(OWNERS_PAN, { source: { ...EMPTY, dishes: [mine] }, entries });
    expect(found[0]).toMatchObject({
      entry: { key: 'own:mine' },
      uses: [CARROT, MUSHROOMS, COCONUT_OIL, RICE],
      lacking: 0,
    });
  });

  test('control: an empty pan gives nothing', () => {
    expect(become([])).toEqual([]);
  });
});

describe('a food that several lines of a dish use (issue 302)', () => {
  const BEEF = 'fdc-174036';

  test('the shipped Frikandelle, breadcrumbs in the mass and as the coating, names them once', () => {
    const loaf = must(classicOf('frikandelle'));
    const crumbs = must(loaf.components).flatMap((c) => c.lines);
    expect(crumbs.filter((l) => l.ref?.id === BREADCRUMBS)).toHaveLength(2);
    const found = must(become([BEEF]).find((d) => d.entry.id === 'frikandelle'));
    expect(found).toMatchObject({ lacking: 1, lacks: ['Breadcrumbs'] });
    expect(lacksLine(found)).toBe('lacks: Breadcrumbs');
  });

  test('the shopping list’s reading of the same dish has them once too, with the amount of the mass', () => {
    const report = classicReport({
      classic: must(classicOf('frikandelle')),
      ingredients: [...shippedNow().catalogue.values()].map(({ id, parentId }) => ({
        id,
        ...(parentId === undefined ? {} : { parentId }),
      })),
      stock: [],
      today: TODAY,
    });
    if (!report.ok) throw new Error(report.error.code);
    const { items } = lackingItems(report, (ref) => ref.id);
    const crumbs = items.filter((i) => i.ref.id === BREADCRUMBS);
    expect(crumbs.map((i) => i.amounts.length)).toEqual([1]);
  });

  test('no shipped dish names a food twice, and each counts what it names', () => {
    const within = classicsWithin(
      shippedNow().classics,
      { ...EMPTY, stock: panStock([ONION], []) },
      shippedNow().catalogue,
      TODAY,
      99,
      'en',
    );
    if (!within.ok) throw new Error('the finder failed');
    const look = classicLookup(within.ingredients, lookupOf(EMPTY), 'en');
    const rows = within.candidates.map((c) => classicRow(c, look));
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.filter((r) => new Set(r.lacks).size !== r.lacks.length)).toEqual([]);
    expect(rows.filter((r) => r.lacks.length !== r.lacking)).toEqual([]);
  });
});

describe('the section’s words', () => {
  test('shown from one ticked ingredient; control: none shows no section', () => {
    expect(becomeShown([])).toBe(false);
    expect(becomeShown([CARROT])).toBe(true);
    expect(becomeShown([CARROT, ONION])).toBe(true);
  });

  test('two lacking lines are named, more are counted, none says nothing', () => {
    expect(lacksLine({ lacking: 0, lacks: [] })).toBeUndefined();
    expect(lacksLine({ lacking: 1, lacks: ['Coconut milk'] })).toBe('lacks: Coconut milk');
    expect(lacksLine({ lacking: 2, lacks: ['Peas', 'Leeks'] })).toBe('lacks: Peas, Leeks');
    expect(lacksLine({ lacking: 3, lacks: ['a', 'b', 'c'] })).toBe('lacks 3 more');
  });
});

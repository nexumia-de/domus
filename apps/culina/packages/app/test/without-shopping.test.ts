// "Without shopping" (docs/behaviour.md, One filter over every dish): which dishes the staples
// alone allow. On the real shipped files and the real catalogue (fetched through a stubbed
// `fetch`), with a stock written here. Not proved: a browser (e2e/without-shopping.mjs), a stock
// read from a storage (the source is built by hand; `withoutShoppingNow` reads the notebook's),
// the native app (its session is tested in packages/linux/test/session.test.ts).
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dishEntries, dishEntriesByKey } from '../src/browse/entries';
import {
  isEmptyFilter,
  matchesFilter,
  parseDishFilter,
  type DishFilter,
} from '../src/browse/filter';
import { activeChoices, dishListView } from '../src/browse/list-view';
import { resetCatalogue } from '../src/catalogue/load';
import { asChosen, chooseFilling, resetChoices } from '../src/classics/choices';
import { classicOf, dishClassics, loadContent, resetContent } from '../src/classics/content';
import { loadNames } from '../src/classics/names';
import { shippedNow } from '../src/cook/entries';
import type { CookSource } from '../src/cook/input';
import { dishPool } from '../src/dishes/pick-dish';
import { readyKeysOf } from '../src/dishes/ready-now';
import {
  applyFillings,
  framesNow,
  hasStaples,
  staplesOnly,
  withoutShoppingOf,
} from '../src/dishes/without-shopping';
import { reset } from '../src/notebook/state';
import { shippedContent } from '../make-classics.mjs';
import { sourceOf } from './everyday-stock.helpers';
import { must } from './must';

const TODAY = '2026-11-30';
const ON: DishFilter = { noShopping: true };
/** Salt, oil, flour, eggs, rice and spices, as the preselection of "Your staples" names them. */
const KITCHEN = [
  'fdc-173468', // salt
  'fdc-group-oil-sunflower',
  'fdc-171413', // olive oil
  'fdc-group-wheat-flour',
  'fdc-group-egg',
  'fdc-group-rice',
  'fdc-170931', // black pepper
  'fdc-171329', // paprika
  'fdc-170932', // cayenne
  'fdc-170923', // cumin
  'fdc-171328', // oregano
  'fdc-170917', // bay leaf
  'fdc-171320', // cinnamon
  'fdc-171326', // nutmeg
  'fdc-170926', // ginger, ground
  'fdc-170924', // curry powder
];
/** What the shipped data gives for them: flat bread, four plain rices and boiled eggs. */
const FOUND = ['bai-mi-fan', 'basmati-chawal', 'chapati', 'gohan', 'khao-suai', 'yude-tamago'];
const SALMON = 'fdc-173686';
const OMELETTE = 'tamagoyaki-omelette';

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

const ids = (keys: ReadonlySet<string>): string[] =>
  [...keys].map((k) => k.replace(/^shipped:/, '')).sort();
const meal = () => must(classicOf('teishoku'));
const mainSlot = () => meal().slots.findIndex((s) => s.role === 'main');
/** Every ingredient of the set meal as it is cooked now. */
const mealIngredients = (): string[] => {
  const dish = must(dishClassics().find((c) => c.id === 'teishoku'));
  return [
    ...new Set(
      (dish.components ?? []).flatMap((c) =>
        c.lines.flatMap((l) => (l.ref?.kind === 'ingredient' ? [l.ref.id] : [])),
      ),
    ),
  ];
};
/** A stock of staples by ingredient id, with no ingredient of its own in the notebook. */
const staples = (always: readonly string[], ticked: readonly string[] = []): CookSource => ({
  ingredients: [],
  components: [],
  dishes: [],
  stock: [...always, ...ticked].map((id) => ({
    id: `s-${id}`,
    ref: { kind: 'ingredient' as const, id },
    ...(always.includes(id) ? { always: true } : {}),
  })),
});

test('with salt, oil, flour, eggs, rice and spices as staples the dishes found are those whose lines are all among them', () => {
  const found = withoutShoppingOf(sourceOf([], KITCHEN), TODAY, shippedNow(), framesNow());
  expect(ids(found.keys)).toEqual(FOUND);
  expect(found.fillings.size).toBe(0);
  // The list under the choice shows exactly these; without the choice every dish.
  const all = dishEntries();
  const view = dishListView(all, ON, '', 'en', { noShopping: found.keys });
  expect(view.rows.map((r) => r.entry.id).sort()).toEqual(FOUND);
  expect(view.narrowed).toBe(true);
  expect(dishListView(all, {}, '', 'en', { noShopping: found.keys }).rows).toHaveLength(all.length);
  // The random pick draws among the same; the other choices still narrow.
  expect(
    dishPool(all, ON, undefined, found.keys)
      .map((e) => e.id)
      .sort(),
  ).toEqual(FOUND);
  expect(
    dishPool(all, { ...ON, cuisine: 'in' }, undefined, found.keys)
      .map((e) => e.id)
      .sort(),
  ).toEqual(['basmati-chawal', 'chapati']);
});

test('control: without staples none is found, whatever else is ticked; without the keys the choice keeps none', () => {
  expect(withoutShoppingOf(staples([]), TODAY, shippedNow(), framesNow()).keys.size).toBe(0);
  // The same foods ticked as there, not as always there: "Only with what I have" finds the six,
  // "Without shopping" none.
  const ticked = sourceOf(KITCHEN, []);
  expect(ids(readyKeysOf(ticked, TODAY, shippedNow()))).toEqual(FOUND);
  expect(withoutShoppingOf(ticked, TODAY, shippedNow(), framesNow()).keys.size).toBe(0);
  expect(hasStaples(ticked)).toBe(false);
  expect(hasStaples(sourceOf([], ['fdc-173468']))).toBe(true);
  const rice = must(dishEntriesByKey().get('shipped:gohan'));
  expect(matchesFilter(rice, ON)).toBe(false);
  expect(matchesFilter(rice, ON, new Set())).toBe(false);
  expect(matchesFilter(rice, ON, new Set(['shipped:gohan']))).toBe(true);
  expect(matchesFilter(rice, {})).toBe(true);
});

test('control: nothing is written to the stock, and what is ticked besides the staples does not count', () => {
  // Rice as a staple, salmon only ticked: a frozen source, so a write would throw.
  const source = staples(['fdc-group-rice'], [SALMON]);
  const before = JSON.stringify(source);
  Object.freeze(source);
  Object.freeze(source.stock);
  source.stock.forEach((item) => Object.freeze(item));
  const found = withoutShoppingOf(source, TODAY, shippedNow(), framesNow());
  expect(JSON.stringify(source)).toBe(before);
  expect(source.stock).toHaveLength(2);
  expect(staplesOnly(source).stock.map((i) => i.ref.id)).toEqual(['fdc-group-rice']);
  // Three plain rices ask for rice and water only (basmati rice asks for salt too).
  expect(ids(found.keys)).toEqual(['bai-mi-fan', 'gohan', 'khao-suai']);
});

test('a frame the staples allow only with another filling is found, and that filling is the one shown', () => {
  // Staples: everything the set meal asks for with the omelette, so not the salmon it ships with.
  chooseFilling(meal(), mainSlot(), OMELETTE);
  const always = mealIngredients();
  resetChoices();
  expect(always).not.toContain(SALMON);
  expect(mealIngredients()).toContain(SALMON);
  const source = staples(always);
  // As shipped the finder does not allow it: "Only with what I have" on the staples leaves it out.
  expect(readyKeysOf(source, TODAY, shippedNow()).has('shipped:teishoku')).toBe(false);
  // Without the frames' alternatives it stays out (control); with them it is found by the omelette.
  expect(withoutShoppingOf(source, TODAY, shippedNow()).keys.has('shipped:teishoku')).toBe(false);
  const found = withoutShoppingOf(source, TODAY, shippedNow(), framesNow());
  expect(found.keys.has('shipped:teishoku')).toBe(true);
  expect([...must(found.fillings.get('teishoku'))]).toEqual([[mainSlot(), OMELETTE]]);
  // Nothing is chosen by asking; the choice is made by `applyFillings`.
  expect(must(dishEntriesByKey().get('shipped:teishoku')).meatFree).toBe(false);
  applyFillings(found.fillings);
  expect(asChosen(meal()).slots[mainSlot()]?.ref?.id).toBe(OMELETTE);
  expect(must(dishEntriesByKey().get('shipped:teishoku')).meatFree).toBe(true);
  // Asked again, the frame is covered as chosen: no filling to change.
  const again = withoutShoppingOf(source, TODAY, shippedNow(), framesNow());
  expect(again.keys.has('shipped:teishoku')).toBe(true);
  expect(again.fillings.size).toBe(0);
  // With the salmon a staple too, the shipped filling stays (control).
  resetChoices();
  const both = withoutShoppingOf(staples([...always, SALMON]), TODAY, shippedNow(), framesNow());
  expect(both.keys.has('shipped:teishoku')).toBe(true);
  expect(both.fillings.size).toBe(0);
});

test('the choice is one of the filter: kept, named, and no empty filter', () => {
  expect(isEmptyFilter(ON)).toBe(false);
  expect(parseDishFilter(JSON.stringify(ON))).toEqual(ON);
  expect(parseDishFilter({ noShopping: 'yes' })).toEqual({});
  expect(activeChoices({ meatFree: true, noShopping: true })).toEqual([
    { kind: 'meatFree' },
    { kind: 'noShopping' },
  ]);
});

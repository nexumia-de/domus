// "For the dish" does not repeat the parts listed above it (issue 142; docs/behaviour.md,
// Classics): over every shipped recipe and frame through `dishView`, which the web app and the
// native app draw, and over dishes of a notebook built here. Not proved here: the drawing
// (e2e/dish-parts.mjs) and the native page.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { chooseAlternative } from '@culina/engine';
import type { Classic } from '@culina/engine';
import { frameContent } from '../make-classics.mjs';
import { dishView, type DishView } from '../src/classics/dish-view';
import { shownOfDish } from '../src/dishes/shown';
import { buildNotebook } from '../src/notebook/build';
import type { ComponentRecord, DishRecord, IngredientRecord } from '../src/records';
import { CLASSIC_DIR, jsonFiles } from './content-texts';
import { must } from './must';

const FRAMES = frameContent() as Classic[];
const RECIPES = jsonFiles(CLASSIC_DIR).map(
  (file) => JSON.parse(readFileSync(file, 'utf8')) as Classic,
);
const viewOf = (classic: Classic): DishView => {
  const shown = dishView(classic, 2, 'en', (id) => id);
  if (!shown.ok) throw new Error(shown.code);
  return shown.view;
};
const frame = (id: string): Classic => must(FRAMES.find((f) => f.id === id));
const optionalParts = (view: DishView): string[] =>
  view.components.filter((c) => c.optional === true).map((c) => c.name);

describe('a shipped dish', () => {
  test.each([...FRAMES, ...RECIPES].map((c) => [c.id, c] as const))(
    '%s: no line for the dish repeats a part, every plain ingredient keeps its line',
    (_, classic) => {
      const view = viewOf(classic);
      const parts = new Set(view.components.map((c) => c.name));
      expect(view.slots.filter((l) => parts.has(l.name))).toEqual([]);
      const plain = classic.slots.flatMap((s) => (s.ref?.kind === 'ingredient' ? [s.ref.id] : []));
      expect(view.slots.map((l) => l.ingredient)).toEqual(plain);
      // Every part a slot names is still on the page, with its lines.
      for (const slot of classic.slots) {
        if (slot.ref?.kind !== 'component') continue;
        const id = slot.ref.id;
        expect(must(view.components.find((c) => c.id === id)).lines.length).toBeGreaterThan(0);
      }
    },
  );

  test('the burrito and the grain salad have no line left for the dish', () => {
    expect(viewOf(frame('burrito')).slots).toEqual([]);
    expect(viewOf(frame('grain-salad')).slots).toEqual([]);
  });

  test('the pizza and the risotto keep their plain ingredients, "optional" included', () => {
    expect(viewOf(frame('pizza-margherita')).slots.length).toBeGreaterThan(0);
    expect(viewOf(frame('risotto')).slots.map((l) => [l.ingredient, l.optional])).toContainEqual([
      'fdc-170416',
      true,
    ]);
  });

  test('an optional part says so itself, the others do not', () => {
    const marked = FRAMES.map((f) => [f.id, optionalParts(viewOf(f))] as const).filter(
      ([, names]) => names.length > 0,
    );
    expect(marked.map(([id, names]) => [id, names.length])).toEqual([
      ['burrito', 1],
      ['teishoku', 1],
    ]);
    const burrito = frame('burrito');
    const slot = must(burrito.slots.find((s) => s.optional === true));
    const part = must(viewOf(burrito).components.find((c) => c.optional === true));
    expect(part.id).toBe(slot.ref?.id);
  });

  test('an optional ingredient part is one line without a heading: the line is marked', () => {
    const salad = structuredClone(frame('grain-salad'));
    const herb = must(salad.slots.find((s) => s.role === 'herb'));
    herb.optional = true;
    const view = viewOf(salad);
    const marked = view.components.flatMap((c) => c.lines).filter((l) => l.optional);
    expect(marked.map((l) => l.key)).toEqual(['herb']);
    expect(optionalParts(view)).toEqual([]);
  });

  test('a chosen filling is not repeated either', () => {
    const tacos = frame('tacos');
    const at = tacos.slots.findIndex((s) => s.role === 'main');
    const chosen = chooseAlternative(tacos, at, 'frijoles-refritos-main');
    expect(viewOf(chosen).slots).toEqual(viewOf(tacos).slots);
  });
});

const ing = (id: string) => ({ kind: 'ingredient' as const, id });
const comp = (id: string) => ({ kind: 'component' as const, id });
const record = (id: string): IngredientRecord =>
  ({ id, name: id, version: { family: id, date: '2026-12-01' } }) as never;
const part = (id: string, lines: ComponentRecord['lines']): ComponentRecord => ({
  id,
  name: id,
  lines,
  version: { family: id, date: '2026-12-01' },
});
const SAUCE = part('u-sauce', [{ ref: ing('u-oil'), amount: { value: 50, unit: 'g' } }]);
const STEW = part('u-stew', [{ ref: ing('u-bean'), amount: { value: 400, unit: 'g' } }]);
const EMPTY = part('u-empty', []);

/** The parts (with "optional" where marked) and the lines for the dish, of an own dish. */
const own = (slots: DishRecord['slots'], components: ComponentRecord[] = [SAUCE, STEW, EMPTY]) => {
  const nb = buildNotebook([record('u-oil'), record('u-bean')], components);
  const dish: DishRecord = {
    id: 'u-dish',
    name: 'Dish',
    portions: 2,
    slots,
    version: { family: 'u-dish', date: '2026-12-01' },
  };
  const shown = shownOfDish(
    nb,
    dish,
    2,
    { lang: 'en', nameOf: (id) => id, lookup: () => undefined, known: [], learned: new Set() },
    { fromStock: (name) => name },
  );
  return {
    parts: shown.components.map((c) => (c.optional === true ? `${c.name} optional` : c.name)),
    slots: shown.slots.map((l) => [l.name, l.amount, l.optional]),
    rows: shown.fillings?.rows.length,
  };
};

describe('an own dish', () => {
  test('a part without an amount (a kept frame) is not repeated, and the slot table keeps it', () => {
    const shown = own([
      { role: 'main', ref: comp('u-stew') },
      { role: 'sauce', ref: comp('u-sauce'), optional: true },
      { role: 'garnish', ref: ing('u-oil'), amount: { value: 5, unit: 'g' }, optional: true },
    ]);
    expect(shown).toEqual({
      parts: ['u-stew', 'u-sauce optional'],
      slots: [['u-oil', '10 g', true]],
      rows: 3,
    });
  });

  test('control: a part with an amount keeps its line, which says the total and "optional"', () => {
    const amount = { value: 20, unit: 'g' as const };
    expect(own([{ role: 'sauce', ref: comp('u-sauce'), amount, optional: true }])).toMatchObject({
      parts: ['u-sauce'],
      slots: [['u-sauce', '40 g', true]],
    });
  });

  test('control: a part with no list above, empty or not in the notebook, keeps its line', () => {
    const shown = own([
      { role: 'main', ref: comp('u-empty') },
      { role: 'side', ref: comp('u-gone') },
    ]);
    expect(shown.slots.length).toBe(2);
  });

  test('a part that another slot or another part needs is not marked optional', () => {
    const twice = own([
      { role: 'main', ref: comp('u-sauce') },
      { role: 'sauce', ref: comp('u-sauce'), optional: true },
    ]);
    expect(twice).toMatchObject({ parts: ['u-sauce'], slots: [] });
    const withSauce = part('u-stew', [...STEW.lines, { ref: comp('u-sauce') }]);
    const nested = own(
      [
        { role: 'main', ref: comp('u-stew') },
        { role: 'sauce', ref: comp('u-sauce'), optional: true },
      ],
      [SAUCE, withSauce],
    );
    expect([...nested.parts].sort()).toEqual(['u-sauce', 'u-stew']);
  });
});

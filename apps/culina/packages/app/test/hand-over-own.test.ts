// What an own dish asks of the shopping list (src/shared-list/own-dish.ts, issue 226): the same
// amounts as its page (`dishParts`) at the portions and with the filling shown, pieces as pieces,
// an optional slot and a component ready in stock left out; and the key it is known by on the list.
// Invented ingredients and components. What this does not prove: the screen
// (e2e/hand-over-fresh.mjs) and the write (test/hand-over.test.ts).
import { describe, expect, test } from 'vitest';
import type { MakeableDish } from '@culina/engine';
import { dishParts } from '../src/components/steps-view';
import { withSwaps } from '../src/dishes/alternatives';
import { buildNotebook } from '../src/notebook/build';
import type { ComponentRecord, DishRecord, IngredientRecord, StockRecord } from '../src/records';
import { offeredOwn } from '../src/screens/hand-over/offered-dish';
import { formatMass } from '../src/shared/mass';
import { ownDishLines } from '../src/shared-list/own-dish';
import { lackingAmounts, type KitchenInput } from '../src/shared-list/report';

const version = (family: string) => ({ family, date: '2026-12-23' });
const g = (value: number) => ({ value, unit: 'g' as const });
const ing = (id: string, amount?: ComponentRecord['lines'][number]['amount']) => ({
  ref: { kind: 'ingredient' as const, id },
  ...(amount === undefined ? {} : { amount }),
});
const component = (id: string, role: string, lines: ComponentRecord['lines']): ComponentRecord => ({
  id,
  name: id,
  role,
  lines,
  version: version(id),
});
const ingredients = [
  { id: 'egg', name: 'Egg', unitWeightG: { value: 50, source: 'test' } },
  ...['butter', 'flour', 'pasta', 'rice', 'parsley', 'cheese', 'salt', 'lime'].map((id) => ({
    id,
    name: id,
  })),
] as unknown as IngredientRecord[];
const roux = component('roux', 'sauce', [ing('butter', g(50)), ing('flour', g(50))]);
const noodles = component('noodles', 'main', [
  ing('pasta', g(250)),
  ing('egg', { value: 1, unit: 'count' }),
  ing('salt'),
  { ref: { kind: 'component', id: 'roux' }, amount: g(100) },
]);
const pilaf = component('pilaf', 'main', [ing('rice', g(200))]);
const nb = buildNotebook(ingredients, [roux, noodles, pilaf]);
const dish: DishRecord = {
  id: 'supper-2',
  name: 'Supper',
  portions: 2,
  slots: [
    { role: 'main', ref: { kind: 'component', id: 'noodles' }, amount: g(200) },
    { role: 'fresh', ref: { kind: 'ingredient', id: 'parsley' }, amount: g(5) },
    {
      role: 'acid',
      ref: { kind: 'ingredient', id: 'lime' },
      amount: { value: 0.5, unit: 'count' },
    },
    { role: 'top', ref: { kind: 'ingredient', id: 'cheese' }, amount: g(20), optional: true },
  ],
  version: version('supper'),
};
const none = (): boolean => false;
const shown = (d: MakeableDish): string[] =>
  d.slots.map(
    (s) => `${s.ref.id}: ${s.amount ? `${+s.amount.value.toFixed(2)} ${s.amount.unit}` : '-'}`,
  );

describe('ownDishLines', () => {
  test('at 2 and at 4 portions: every component to its ingredients in the order of the page, pieces as pieces, the optional cheese left out', () => {
    // 400 g of noodles are one run (250 g pasta, 50 g egg, 100 g roux).
    expect(shown(ownDishLines(nb, dish, 2, none))).toEqual([
      'butter: 50 g',
      'flour: 50 g',
      'pasta: 250 g',
      'egg: 1 count',
      'salt: -',
      'parsley: 10 g',
      'lime: 1 count',
    ]);
    expect(shown(ownDishLines(nb, dish, 4, none))).toEqual([
      'butter: 100 g',
      'flour: 100 g',
      'pasta: 500 g',
      'egg: 2 count',
      'salt: -',
      'parsley: 20 g',
      'lime: 2 count',
    ]);
  });

  test('the grams are those of the page', () => {
    const page = dishParts(nb, dish, 3, { fromStock: (n) => n }).flatMap((p) =>
      p.lines.flatMap((l) => (l.ingredient === undefined ? [] : [[l.ingredient, l.amount]])),
    );
    const onPage = new Map(page as [string, string][]);
    const weighed = ownDishLines(nb, dish, 3, none).slots.filter((s) => s.amount?.unit === 'g');
    expect(weighed.length).toBe(4);
    for (const s of weighed)
      expect(formatMass(s.amount?.value ?? 0, 'g'), s.ref.id).toBe(onPage.get(s.ref.id));
  });

  test('a component ready in stock is not bought for, nor what is below it', () => {
    expect(shown(ownDishLines(nb, dish, 2, (id) => id === 'noodles'))).toEqual([
      'parsley: 10 g',
      'lime: 1 count',
    ]);
    expect(shown(ownDishLines(nb, dish, 2, (id) => id === 'roux'))).not.toContain('butter: 50 g');
  });
});

describe('offeredOwn', () => {
  const kitchen = (stock: StockRecord[] = []): KitchenInput => ({
    lang: 'en',
    source: { ingredients, components: [roux, noodles, pilaf], dishes: [dish], stock },
    catalogue: new Map(),
    today: '2026-12-23',
  });
  const text = (a: { value: number; unit: string }): string => `${+a.value.toFixed(2)} ${a.unit}`;
  const asked = (d: ReturnType<typeof offeredOwn>, stock?: StockRecord[]) => {
    const found = d.lack(kitchen(stock));
    return found && lackingAmounts(found, 'en', text).map((l) => `${l.id} ${l.amount}`.trim());
  };

  test('known by its family, whatever the version; a filling swapped for now is another key and its own lines', () => {
    const plain = offeredOwn(nb, dish, dish, 2, none);
    expect(plain.key).toBe('own:supper');
    const swapped = withSwaps(nb, dish, new Map([[0, 'pilaf']])).dish;
    const other = offeredOwn(nb, dish, swapped, 2, none);
    expect(other.key).toBe('own:supper#0=pilaf');
    expect(other.id).toBe('supper-2');
    expect(asked(other)).toEqual(['rice 400 g', 'parsley 10 g', 'lime 1 count']);
  });

  test('against a stock: what is there is not asked for, a short line for the rest', () => {
    const stock = [
      { id: 'pasta', ref: { kind: 'ingredient', id: 'pasta' }, amount: g(100) },
      { id: 'butter', ref: { kind: 'ingredient', id: 'butter' } },
    ] as StockRecord[];
    expect(asked(offeredOwn(nb, dish, dish, 2, none), stock)).toEqual([
      'flour 50 g',
      'pasta 150 g',
      'egg 1 count',
      'salt',
      'parsley 10 g',
      'lime 1 count',
    ]);
  });
});

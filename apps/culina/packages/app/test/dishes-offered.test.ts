// Which dishes may be offered outside the walk (src/dishes/offered.ts), over entries written by
// hand. Not proved here: the screens that use it (What it can become, the skill line).
import { expect, test } from 'vitest';
import type { DishEntry } from '../src/browse/entry';
import { offeredTest } from '../src/dishes/offered';

const e = (id: string, over: Partial<DishEntry> = {}): DishEntry => ({
  key: `shipped:${id}`,
  origin: 'shipped',
  id,
  name: id,
  href: `#/classic/${id}`,
  characters: [],
  complete: true,
  ...over,
});

const roast = e('roast');
const salad = e('salad', { meatFree: true });
const copy = e('roast-copy', { key: 'own:roast-copy', origin: 'own', copyOf: 'roast' });
const all = [roast, salad, copy];

test('"Not for me" on the own copy leaves out the shipped dish too, and the other way round', () => {
  const ok = offeredTest(all, new Map([['own:roast-copy', 'not-for-me']]), {});
  expect(all.filter(ok).map((x) => x.id)).toEqual(['salad']);
  const back = offeredTest(all, new Map([['shipped:roast', 'not-for-me']]), {});
  expect(all.filter(back).map((x) => x.id)).toEqual(['salad']);
});

test('"Without meat and fish" keeps only dishes known to be without', () => {
  expect(all.filter(offeredTest(all, new Map(), { meatFree: true })).map((x) => x.id)).toEqual([
    'salad',
  ]);
});

test('control: no verdict and no filter offers every dish', () => {
  expect(all.filter(offeredTest(all, new Map([['shipped:salad', 'good']]), {}))).toHaveLength(3);
});

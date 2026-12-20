// "Next time, change one thing" (src/dishes/next-time.ts) and "This can become"
// (src/dishes/become.ts) over entries written by hand. Not proved here: the screens (e2e/cook-today.mjs).
import { describe, expect, test } from 'vitest';
import type { DishEntry } from '../src/browse/entry';
import { canBecome } from '../src/dishes/become';
import { nextTime } from '../src/dishes/next-time';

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

describe('next time', () => {
  const dish = e('gratin', { characters: ['creamy', 'cheesy', 'baked'], course: 'main' });
  const twin = e('bake', { characters: ['creamy', 'cheesy', 'baked'], course: 'main' });
  const odd = e('salad', { characters: ['light', 'uncooked'], course: 'main' });

  test('a frame says to change a filling, before a slot or a close dish', () => {
    expect(nextTime(dish, true, true, [dish, twin])).toEqual({ kind: 'frame' });
  });
  test('a swappable slot says to swap one ingredient', () => {
    expect(nextTime(dish, false, true, [dish, twin])).toEqual({ kind: 'swap' });
  });
  test('else the closest dish, never the dish itself', () => {
    expect(nextTime(dish, false, false, [dish, twin])).toMatchObject({
      kind: 'like',
      entry: { id: 'bake' },
    });
  });
  test('control: nothing close, nothing to say', () => {
    expect(nextTime(dish, false, false, [dish, odd])).toBeUndefined();
  });
});

describe('this can become', () => {
  const lines = new Map([
    ['shipped:a', ['potato', 'cream']],
    ['shipped:b', ['potato']],
    ['shipped:c', ['rice']],
  ]);
  const up = (id: string): string[] =>
    id === 'new-potato' ? ['new-potato', 'potato'] : id === 'cream' ? ['cream', 'dairy'] : [id];
  const list = [e('a'), e('b'), e('c')];

  test('dishes that use a pan ingredient, the most used first', () => {
    const r = canBecome(list, lines, ['potato', 'cream'], up, 5);
    expect(r.map((x) => `${x.entry.id}:${x.uses}`)).toEqual(['a:2', 'b:1']);
  });
  test('a member of a group the dish names counts, and the limit holds', () => {
    expect(canBecome(list, lines, ['new-potato'], up, 1).map((x) => x.entry.id)).toEqual(['a']);
  });
  test('control: an empty pan or nothing used gives nothing', () => {
    expect(canBecome(list, lines, [], up, 5)).toEqual([]);
    expect(canBecome(list, lines, ['kale'], up, 5)).toEqual([]);
  });
});

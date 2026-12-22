// "Next time, change one thing" (src/dishes/next-time.ts) over entries written by hand. Not proved
// here: the screens (e2e/cook-today.mjs).
import { describe, expect, test } from 'vitest';
import type { DishEntry } from '../src/browse/entry';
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

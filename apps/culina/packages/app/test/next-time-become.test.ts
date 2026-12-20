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
    // b is all potato, a half: b first since the share ranks (was a, by the order of the list).
    expect(canBecome(list, lines, ['new-potato'], up, 1).map((x) => x.entry.id)).toEqual(['b']);
  });
  test('two vegetables do not make a pot roast: under half of a dish covered is not offered', () => {
    const roast = new Map([
      [
        'shipped:roast',
        ['beef', 'vinegar', 'onion', 'carrot', 'celeriac', 'raisin', 'gingerbread'],
      ],
      ['shipped:soup', ['onion', 'carrot', 'pea']],
    ]);
    const pan = ['coconut-oil', 'onion', 'carrot', 'mushroom'];
    const r = canBecome([e('roast'), e('soup')], roast, pan, (id) => [id], 5);
    expect(r.map((x) => x.entry.id)).toEqual(['soup']);
  });
  test('ranked by how much of the dish the pan covers, the whole pan used first', () => {
    const many = new Map([
      ['shipped:big', ['rice', 'egg', 'scallion', 'ham', 'peas']],
      ['shipped:fried-rice', ['rice', 'egg', 'scallion', 'soy']],
      ['shipped:boiled-egg', ['egg']],
    ]);
    const r = canBecome(
      [e('boiled-egg'), e('big'), e('fried-rice')],
      many,
      ['rice', 'egg', 'scallion'],
      (id) => [id],
      5,
    );
    expect(r.map((x) => `${x.entry.id}:${x.share.toFixed(2)}`)).toEqual([
      'fried-rice:0.75',
      'big:0.60',
      'boiled-egg:1.00',
    ]);
  });
  test('what the kitchen has anyway counts for neither side of the share', () => {
    const fried = new Map([['shipped:fried-rice', ['rice', 'egg', 'salt', 'oil', 'soy']]]);
    const list1 = [e('fried-rice')];
    expect(canBecome(list1, fried, ['rice'], (id) => [id], 5)).toEqual([]);
    expect(
      canBecome(list1, fried, ['rice'], (id) => [id], 5, ['salt', 'oil', 'soy']).map(
        (x) => x.share,
      ),
    ).toEqual([0.5]);
  });
  test('control: an empty pan or nothing used gives nothing', () => {
    expect(canBecome(list, lines, [], up, 5)).toEqual([]);
    expect(canBecome(list, lines, ['kale'], up, 5)).toEqual([]);
  });
});

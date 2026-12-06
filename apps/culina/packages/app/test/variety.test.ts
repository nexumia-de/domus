// The dishes the variety view reads (docs/behaviour.md#variety): every dish the one dish filter
// keeps, with its day, cuisine, frame and techniques, and what `varietyOf` makes of them on a
// fixed `today`. The shipped figures are what the data gives on 2026-12-03; a new dish or step
// that changes one makes the test fail until the figures here and the behaviour doc are looked
// at. What it does not prove: the screen (e2e/variety.mjs) and the engine's rules (its vectors).
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { TECHNIQUES, varietyOf } from '@culina/engine';
import type { DishEntry } from '../src/browse/entry';
import { CLASSICS, FRAMES } from '../src/classics';
import { loadContent, resetContent } from '../src/classics/content';
import { cookedDaysByKey } from '../src/dishes/cooked-days';
import { reset, state } from '../src/notebook/state';
import type { DishRecord } from '../src/records';
import { practisingDishes } from '../src/techniques/dishes';
import type { PractisingDish } from '../src/techniques/practising';
import { varietyDishes } from '../src/variety/dishes';

const entry = (id: string, more: Partial<DishEntry> = {}): DishEntry => ({
  key: `${more.origin ?? 'shipped'}:${id}`,
  origin: 'shipped',
  id,
  name: id,
  href: `#/classic/${id}`,
  characters: [],
  complete: true,
  ...more,
});

describe('the dishes of the variety view', () => {
  const dishes: PractisingDish[] = [
    { entry: entry('stew', { cuisine: 'de', meatFree: false }), techniques: new Set(['sear']) },
    {
      entry: entry('tacos', { cuisine: 'mx', frame: true }),
      techniques: new Set(['sear', 'fold']),
    },
    {
      entry: entry('my-tacos', { origin: 'own', frame: true, copyOf: 'tacos', meatFree: true }),
      techniques: new Set(),
    },
    { entry: entry('soup', { cuisine: 'fr', meatFree: true }), techniques: new Set(['simmer']) },
  ];
  const days = new Map([
    ['shipped:stew', '2026-11-01'],
    ['shipped:tacos', '2026-10-01'],
    ['own:my-tacos', '2026-11-15'],
  ]);

  test('carry the day, the cuisine, the frame and the techniques of each dish', () => {
    expect(varietyDishes(dishes, days, {})).toEqual([
      { day: '2026-11-01', cuisine: 'de', frame: undefined, techniques: ['sear'] },
      { day: '2026-10-01', cuisine: 'mx', frame: 'tacos', techniques: ['sear', 'fold'] },
      { day: '2026-11-15', cuisine: undefined, frame: 'tacos', techniques: [] },
      { day: undefined, cuisine: 'fr', frame: undefined, techniques: ['simmer'] },
    ]);
  });

  test('a copy kept from a frame counts for that frame, with the frame itself', () => {
    const result = varietyOf(varietyDishes(dishes, days, {}), '2026-12-03');
    expect(result.frames.thisYear).toEqual([{ id: 'tacos', count: 2 }]);
  });

  test('leave out what the one dish filter leaves out', () => {
    const result = varietyOf(varietyDishes(dishes, days, { meatFree: true }), '2026-12-03');
    expect(result.cuisines.thisYear).toEqual([]);
    expect(result.techniques.thisYear).toEqual([]);
    expect(result.frames.thisYear).toEqual([{ id: 'tacos', count: 1 }]);
  });

  test('"Without shopping" keeps only the dishes the staples allow', () => {
    const staples = new Set(['shipped:stew']);
    const read = varietyDishes(dishes, days, { noShopping: true }, staples);
    expect(read.map((d) => d.cuisine)).toEqual(['de']);
    expect(varietyDishes(dishes, days, { noShopping: true })).toEqual([]);
  });

  test('a control with no day kept shows the empty state', () => {
    expect(varietyOf(varietyDishes(dishes, new Map(), {}), '2026-12-03').cooked).toBe(false);
  });
});

describe('the shipped dishes', () => {
  beforeEach(async () => {
    reset();
    resetContent();
    await loadContent(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            format: 'culina-classics',
            formatVersion: 1,
            classics: [...CLASSICS, ...FRAMES],
            techniques: TECHNIQUES,
          }),
      }),
    );
  });
  afterEach(() => {
    reset();
    resetContent();
  });

  test('a year of days over the shipped dishes and a copy of a frame in the notebook', () => {
    const copy: DishRecord = {
      id: 'u-burger',
      name: 'My burger',
      portions: 2,
      slots: [],
      version: { family: 'u-burger', date: '2026-11-20' },
      'x-origin': { classic: 'burger-plate' },
    } as unknown as DishRecord;
    state.dishes = [copy];
    const days = cookedDaysByKey(
      [copy],
      new Map([['u-burger', '2026-11-20']]),
      new Map([
        ['sauerbraten', '2026-01-05'],
        ['burger-plate', '2025-09-01'],
        ['gratin-dauphinois', '2026-11-25'],
      ]),
    );
    const result = varietyOf(varietyDishes(practisingDishes(), days, {}), '2026-12-03');
    expect(result.cooked).toBe(true);
    // The frame cooked a year ago and its copy cooked this month: one this year, none left aside.
    expect(result.frames.thisYear).toEqual([{ id: 'burger-plate', count: 1 }]);
    expect(result.frames.notForLong).toEqual([]);
    // Searing is named by the sauerbraten (January) and the burger plate (a year ago): one this
    // year, and last cooked in January, more than three months ago.
    expect(result.techniques.thisYear.find((x) => x.id === 'sear')).toEqual({
      id: 'sear',
      count: 1,
    });
    expect(result.techniques.notForLong.find((x) => x.id === 'sear')).toEqual({
      id: 'sear',
      last: '2026-01-05',
    });
    expect(result.techniques.thisYear.find((x) => x.id === 'knife-cuts')?.count).toBe(1);
  });
});

// A verdict given on a dish's page keeps today as the day it was cooked, and its Undo takes back what
// it wrote (docs/behaviour.md#verdict-after-cooking, issue 258). Fake-indexeddb and an injected
// clock; the page, the toast and the focus are driven in e2e/dish-verdict-today.mjs.
import { describe, expect, test } from 'vitest';
import {
  clearCooked,
  cookedOn,
  giveVerdict,
  giveVerdictToday,
  markCooked,
  verdictOf,
} from '../src/notebook';
import { onCookedChange } from '../src/notebook/cooked';
import { state } from '../src/notebook/state';
import type { Store } from '../src/store';
import { must } from './must';
import { startWithStock } from './stock-helpers';

const OWN = 'example-vegetable-plate';
const SHIPPED = 'bratkartoffeln';
const start = async () => {
  const clock = { now: '2026-12-01T12:00:00.000Z' };
  await startWithStock({ now: () => clock.now });
  return clock;
};
const kept = async (...args: Parameters<typeof giveVerdictToday>) => {
  const done = await giveVerdictToday(...args);
  if (!done.ok) throw new Error(done.error.code);
  return done;
};
/** When the row of the day was last written. */
const written = async () => {
  const rows = await must(state.store).listRows('cooked');
  return rows.ok ? rows.rows.map((r) => r.updatedAt) : [];
};

describe('a verdict marks the dish as cooked today', () => {
  test.each([
    ['own', OWN],
    ['shipped', SHIPPED],
  ] as const)('%s dish never marked: both are kept, Undo takes back both', async (origin, id) => {
    await start();
    const done = await kept(origin, id, 'good', 'less salt');
    expect(done.marked).toBe(true);
    expect(cookedOn(origin, id)).toBe('2026-12-01');
    expect(verdictOf(origin, id)).toEqual({ verdict: 'good', note: 'less salt' });
    expect((await done.undo()).ok).toBe(true);
    expect(cookedOn(origin, id)).toBeUndefined();
    expect(verdictOf(origin, id)).toBeUndefined();
  });

  test('marked on an earlier day with a verdict: today replaces it, Undo brings back both', async () => {
    const clock = await start();
    await markCooked('own', OWN);
    await giveVerdict('own', OWN, 'okay', 'too dry');
    clock.now = '2026-12-23T12:00:00.000Z';
    const done = await kept('own', OWN, 'good');
    expect(done.marked).toBe(true);
    expect(cookedOn('own', OWN)).toBe('2026-12-23');
    expect((await done.undo()).ok).toBe(true);
    expect(cookedOn('own', OWN)).toBe('2026-12-01');
    expect(verdictOf('own', OWN)).toEqual({ verdict: 'okay', note: 'too dry' });
  });

  test('already marked for today: the day is not written again, and Undo leaves it', async () => {
    const clock = await start();
    await markCooked('shipped', SHIPPED);
    const before = await written();
    clock.now = '2026-12-01T18:00:00.000Z';
    let told = 0;
    const stop = onCookedChange(() => (told += 1));
    const done = await kept('shipped', SHIPPED, 'good');
    expect(done.marked).toBe(false);
    expect(await written()).toEqual(before);
    expect((await done.undo()).ok).toBe(true);
    stop();
    expect(told).toBe(0);
    expect(cookedOn('shipped', SHIPPED)).toBe('2026-12-01');
    expect(verdictOf('shipped', SHIPPED)).toBeUndefined();
  });

  test("the day is the device's: 00:30 in Berlin is the new day", async () => {
    const clock = await start();
    clock.now = '2026-12-22T23:30:00.000Z';
    state.timeZone = 'Europe/Berlin';
    await kept('shipped', SHIPPED, 'okay');
    expect(cookedOn('shipped', SHIPPED)).toBe('2026-12-23');
  });
});

describe('a store that refuses', () => {
  test.each([
    ['no day before', false],
    ['a day before', true],
  ])('the verdict: the day goes back to what it was (%s)', async (_name, marked) => {
    const clock = await start();
    if (marked) await markCooked('own', OWN);
    const before = cookedOn('own', OWN);
    clock.now = '2026-12-23T12:00:00.000Z';
    const real = must(state.store);
    state.store = {
      ...real,
      put: (kind, record) =>
        kind === 'verdicts'
          ? Promise.resolve({ ok: false, error: { code: 'quota-exceeded' } })
          : real.put(kind, record),
    } as Store;
    const done = await giveVerdictToday('own', OWN, 'good');
    state.store = real;
    expect(done.ok === false && done.error.code).toBe('quota-exceeded');
    expect(verdictOf('own', OWN)).toBeUndefined();
    expect(cookedOn('own', OWN)).toBe(before);
  });

  test.each([
    ['no day before', false],
    ['a day before', true],
  ])('the day, in an Undo: the verdict given stays too (%s)', async (_name, marked) => {
    const clock = await start();
    if (marked) {
      await markCooked('own', OWN);
      await giveVerdict('own', OWN, 'okay', 'too dry');
    }
    const before = [cookedOn('own', OWN), verdictOf('own', OWN)];
    clock.now = '2026-12-23T12:00:00.000Z';
    const done = await kept('own', OWN, 'good');
    const real = must(state.store);
    const refused = { ok: false, error: { code: 'quota-exceeded' } } as const;
    state.store = {
      ...real,
      put: (kind, record) =>
        kind === 'cooked' ? Promise.resolve(refused) : real.put(kind, record),
      remove: (kind, id) => (kind === 'cooked' ? Promise.resolve(refused) : real.remove(kind, id)),
    } as Store;
    const back = await done.undo();
    state.store = real;
    expect(back.ok === false && back.error.code).toBe('quota-exceeded');
    expect(cookedOn('own', OWN)).toBe('2026-12-23');
    expect(verdictOf('own', OWN)).toEqual({ verdict: 'good' });
    // The way back is still there once the store writes again.
    expect((await done.undo()).ok).toBe(true);
    expect([cookedOn('own', OWN), verdictOf('own', OWN)]).toEqual(before);
  });

  test('a dish that is not there gets neither', async () => {
    await start();
    const done = await giveVerdictToday('own', 'u-nothing', 'good');
    expect(done.ok === false && done.error.code).toBe('not-found');
  });

  test('control: a verdict at the end of cooking keeps no day by itself', async () => {
    await start();
    await clearCooked('shipped', SHIPPED);
    await giveVerdict('shipped', SHIPPED, 'good');
    expect(cookedOn('shipped', SHIPPED)).toBeUndefined();
  });
});

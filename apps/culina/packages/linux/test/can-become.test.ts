// "What it can become" of the native app (issue 248) on the shipped content and catalogue, the
// shared database in memory, the clock and the idle turns driven by hand: the same dishes in the same
// order as the web app's `panDishesOf` for an input built here, the staples of the stock or the
// preselection, "Without meat and fish" with a control, the filling a frame is offered with, and
// when the dishes are asked again. The ids of the first test are also in the web app's own test
// (packages/app/test/pan-dishes.test.ts). Proves what the page is handed; not GJS, the idle source,
// how long a phone takes or the page (`npm run interact`).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { createMemoryStore } from '@nexumia-de/hospes';
import {
  STAPLES,
  dishClassics,
  framesNow,
  lacksLine,
  panDishesOf,
  resetChoices,
  type PanDish,
} from '@culina/app/core';
import { shippedContent } from '@culina/app/make-classics.mjs';
import { createCanBecome } from '../src/can-become';
import { createSession, type Session, type SessionOptions } from '../src/session';

const TODAY = '2026-12-22';
const CHICKEN = 'fdc-group-chicken';
const CAULIFLOWER = 'fdc-169986';
const RICE = 'fdc-group-rice';
const TOMATO = 'fdc-170457';
const BARLEY = 'fdc-170284';
const PAN = [CHICKEN, CAULIFLOWER, RICE];

const content = shippedContent();
const catalogue = JSON.parse(
  readFileSync(fileURLToPath(import.meta.resolve('@culina/app/catalogue.json')), 'utf8'),
) as unknown;

/** A value that the test knows is there. */
const must = <T>(value: T | undefined): T => {
  if (value === undefined) throw new Error('expected a value');
  return value;
};

const make = async () => {
  const kept = new Map<string, string>();
  let tick = 0;
  const session = createSession({
    store: createMemoryStore(),
    content,
    catalogue,
    lang: 'en',
    today: () => TODAY,
    now: () => new Date(Date.UTC(2026, 11, 22, 9, 0, tick++)).toISOString(),
    newId: () => `u-${tick++}`,
    prefs: {
      get: (key) => kept.get(key) ?? null,
      set: (key, value) => (kept.set(key, value), true),
    },
    names: { home: 'Home', unnamed: 'Unnamed' },
    adapter: (() => {
      throw new Error('no storage in this test');
    }) as unknown as SessionOptions['adapter'],
    setTimer: () => 0,
    clearTimer: () => undefined,
  });
  await session.open();
  await session.load();
  const turns: (() => void)[] = [];
  let time = 0;
  let changes = 0;
  const work = createCanBecome({
    session,
    lang: 'en',
    today: () => TODAY,
    later: (next) => void turns.push(next),
    // Every look at the clock is a slice's end: one step a turn.
    clock: () => (time += 100),
  }).work(() => (changes += 1));
  const settle = (): PanDish[] | undefined => {
    while (turns.length > 0) must(turns.shift())();
    return work.now()?.dishes.slice();
  };
  return { session, work, turns, settle, changes: () => changes };
};

/** The web app's rule for the same foods, its input built here. */
const webDishes = (
  session: Session,
  pan: readonly string[],
  over: { staples?: readonly string[]; meatFree?: boolean } = {},
): PanDish[] =>
  panDishesOf({
    source: { ingredients: [], components: [], dishes: [], stock: [] },
    pan,
    staples: over.staples ?? STAPLES.map((s) => s.id),
    today: TODAY,
    shipped: { classics: dishClassics(), catalogue: session.catalogue(), lang: 'en' },
    frames: framesNow(),
    entries: new Map(session.entries().map((e) => [e.key, e])),
    meatFree: over.meatFree ?? false,
  });
const ids = (dishes: readonly PanDish[] | undefined): string[] =>
  (dishes ?? []).map((d) => d.entry.id);

afterEach(() => resetChoices());

describe('the dishes', () => {
  test('chicken, cauliflower and rice: the web app’s dishes in its order', async () => {
    const { session, work, settle } = await make();
    work.refresh(PAN);
    const found = settle();
    expect(ids(found)).toEqual([
      'fried-egg-rice-plate',
      'dan-chao-fan',
      'cavolfiore-balsamella',
      'souvlaki-kotopoulo',
      'arroz-rojo',
    ]);
    expect(found).toEqual(webDishes(session, PAN));
    expect(work.now()?.ticked).toBe(3);
    session.stop();
  });

  test('the staples set up in the stock count, a ticked food in it does not; before, the preselection', async () => {
    const { session, work, settle } = await make();
    work.refresh([TOMATO]);
    const before = settle();
    // One staple: far fewer dishes are within reach than with the preselection.
    await session.staples.save(['fdc-173468'], []);
    await session.tick('fdc-group-pasta');
    work.refresh([TOMATO]);
    const after = settle();
    expect(after).toEqual(webDishes(session, [TOMATO], { staples: ['fdc-173468'] }));
    expect(after).not.toEqual(before);
    session.stop();
  });

  test('"Without meat and fish" leaves out the chicken; control: without it one uses it', async () => {
    const { session, work, settle } = await make();
    work.refresh(PAN);
    expect(settle()?.some((d) => d.uses.includes(CHICKEN))).toBe(true);
    session.setDishFilter({ meatFree: true });
    work.refresh(PAN);
    const found = settle();
    expect(found?.length).toBeGreaterThan(0);
    expect(found?.every((d) => d.entry.meatFree === true)).toBe(true);
    expect(found).toEqual(webDishes(session, PAN, { meatFree: true }));
    session.stop();
  });

  test('a frame offered with another filling is that dish after `applyFilling`, and is asked again', async () => {
    const { session, work, settle, turns } = await make();
    const uses = (id: string): boolean => {
      const shown = session.shown(id, 2, (key) => key);
      return JSON.stringify(shown).includes(TOMATO);
    };
    work.refresh([TOMATO, BARLEY]);
    const salad = must(settle()?.find((d) => d.entry.id === 'grain-salad'));
    expect(salad.uses).toEqual([TOMATO, BARLEY]);
    expect(uses('grain-salad')).toBe(false);
    let told = 0;
    session.subscribe(() => (told += 1));
    session.applyFilling('grain-salad', must(salad.filling));
    expect([uses('grain-salad'), told]).toEqual([true, 1]);
    work.refresh([TOMATO, BARLEY]);
    expect(turns).toHaveLength(1);
    expect(must(settle()?.find((d) => d.entry.id === 'grain-salad')).filling).toBeUndefined();
    session.stop();
  });
});

describe('what a dish lacks', () => {
  test('the shipped Frikandelle, breadcrumbs in two of its lines, names them once (issue 302)', async () => {
    const { session, work, settle } = await make();
    work.refresh(['fdc-174036']);
    const found = must(settle()?.find((d) => d.entry.id === 'frikandelle'));
    expect(lacksLine(found)).toBe('lacks: Breadcrumbs');
    session.stop();
  });
});

describe('when they are worked out', () => {
  test('a tick is not held up: nothing in its turn, then one slice a turn, the old dishes until the end', async () => {
    const { session, work, turns, settle, changes } = await make();
    work.refresh([RICE]);
    expect([work.busy(), work.now(), turns.length]).toEqual([true, undefined, 1]);
    const rice = settle();
    const before = changes();
    work.refresh(PAN);
    for (let n = 0; n < 5; n++) must(turns.shift())();
    expect([work.busy(), changes() - before]).toEqual([true, 1]);
    expect(work.now()?.dishes).toEqual(rice);
    settle();
    expect([work.busy(), changes() - before, work.now()?.ticked]).toEqual([false, 2, 3]);
    session.stop();
  });

  test('another food drops the work; the same foods are not asked twice; none ticked clears it', async () => {
    const { session, work, turns, settle } = await make();
    work.refresh(PAN);
    must(turns.shift())();
    work.refresh([RICE]);
    expect(settle()).toEqual(webDishes(session, [RICE]));
    work.refresh([RICE]);
    expect([work.busy(), turns.length]).toEqual([false, 0]);
    work.refresh(PAN);
    work.refresh([]);
    expect([work.busy(), work.now()]).toEqual([false, undefined]);
    expect(settle()).toBeUndefined();
    session.stop();
  });

  test('a page that is left drops the work and has it again when it comes back; a finished one stays', async () => {
    const { session, work, settle, turns } = await make();
    work.refresh(PAN);
    must(turns.shift())();
    work.drop();
    expect([settle(), work.busy()]).toEqual([undefined, false]);
    work.refresh(PAN);
    expect(settle()).toHaveLength(5);
    work.drop();
    work.refresh(PAN);
    expect([turns.length, work.now()?.dishes.length]).toEqual([0, 5]);
    session.stop();
  });
});

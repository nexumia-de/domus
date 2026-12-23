// "Your staples" of the native app through its session, on the shipped catalogue and the shared
// database in memory: the preselection, Save and its Undo, "Without shopping" after it, "It's gone"
// in a shared space (with the list) and in one on this device only (without), "It's there again", and
// back when bought. Not proved here: the pages (scripts/interact.mjs), a real storage, two devices.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, test } from 'vitest';
import { createMemoryStore, localChange } from '@nexumia-de/hospes';
import { STAPLES, STOCK } from '@culina/app/core';
import { shippedContent } from '@culina/app/make-classics.mjs';
import { createSession, type Session, type SessionOptions } from '../src/session';

const content = shippedContent();
const catalogue = JSON.parse(
  readFileSync(fileURLToPath(import.meta.resolve('@culina/app/catalogue.json')), 'utf8'),
) as unknown;
const SALT = 'fdc-173468';
const RICE = 'fdc-group-rice';
const BUTTER = 'fdc-group-butter';
const TOFU = 'fdc-172475';
const NO_SHOPPING = { noShopping: true } as const;
const LIST_ALL = { have: false, order: 'name' } as const;
const PRESELECTED = STAPLES.map((staple) => staple.id);

const open: Session[] = [];
afterEach(() => {
  for (const session of open.splice(0)) session.stop();
});

async function make(shared = false) {
  const store = createMemoryStore();
  const kept = new Map<string, string>();
  let tick = 0;
  const now = (): string => new Date(Date.UTC(2026, 11, 23, 9, 0, tick++)).toISOString();
  const session = createSession({
    store,
    content,
    catalogue,
    lang: 'en',
    today: () => '2026-12-23',
    now,
    newId: () => `u-${tick++}`,
    prefs: {
      get: (key) => kept.get(key) ?? null,
      set: (key, value) => (kept.set(key, value), true),
    },
    names: { home: 'Home', unnamed: 'Unnamed' },
    adapter: (() => {
      throw new Error('no storage in this test');
    }) as unknown as SessionOptions['adapter'],
    isOnline: () => false,
    setTimer: () => 0,
    clearTimer: () => undefined,
  });
  open.push(session);
  if (shared) {
    await store.putSpace({
      id: 'c'.repeat(32),
      secret: 's',
      name: 'Flat',
      storage: { type: 'github', address: 'o/r' },
    } as never);
  }
  await session.open();
  await session.load();
  const spaceId = session.state().space?.id ?? '';
  const live = async (collection: string): Promise<Record<string, Record<string, unknown>>> =>
    Object.fromEntries(
      (await store.readCollection(spaceId, collection)).records
        .filter((record) => record.deleted !== true)
        .map((record) => [record.key, record.value as Record<string, unknown>]),
    );
  const put = (collection: string, key: string, value: unknown) =>
    localChange(store, spaceId, collection, now, () => ({ put: [{ key, value }] }));
  return { session, store, live, put };
}
const must = <T>(value: T | undefined): T => {
  if (value === undefined) throw new Error('expected a value');
  return value;
};

test('a first visit starts from the preselection, every one in the catalogue, and writes nothing', async () => {
  const { session, live } = await make();
  expect(session.staples.now()).toEqual([]);
  expect(session.staples.start()).toEqual({ offered: PRESELECTED, chosen: PRESELECTED, setUp: [] });
  expect(PRESELECTED).toHaveLength(31);
  expect(await live(STOCK)).toEqual({});
});

test('Save marks them always there, "Without shopping" then finds dishes, Undo takes all back', async () => {
  const { session, live } = await make();
  expect(session.cookView(NO_SHOPPING, LIST_ALL).noStaples).toBe(true);
  const chosen = PRESELECTED.filter((id) => id !== SALT);
  const undo = must(await session.staples.save([...chosen, TOFU, 'no-such-food'], []));
  const stock = await live(STOCK);
  expect(Object.keys(stock).sort()).toEqual([...chosen, TOFU].sort());
  expect(stock[RICE]).toEqual({ present: true, always: true });
  const cook = session.cookView(NO_SHOPPING, LIST_ALL);
  expect(cook.noStaples).toBe(false);
  expect(cook.rows.length).toBeGreaterThan(0);
  // A later visit: what is set up is ticked, the rest of the preselection stays offered.
  const later = session.staples.start();
  expect(later.chosen.sort()).toEqual([...chosen, TOFU].sort());
  expect(later.offered).toEqual([...PRESELECTED, TOFU]);
  expect(await undo()).toBe(true);
  expect(session.staples.now()).toEqual([]);
  expect(session.state().stock).toEqual([]);
});

test('Save writes only what the cook changed: what another device did meanwhile stays', async () => {
  const { session, live, put } = await make(true);
  await session.staples.save([SALT, RICE], []);
  const { chosen, setUp, offered } = session.staples.start();
  expect(setUp.sort()).toEqual([SALT, RICE].sort());
  // While the page is open: butter, listed and not ticked, becomes a staple, and rice stops being one.
  expect(offered).toContain(BUTTER);
  await put(STOCK, BUTTER, { present: true, always: true });
  await put(STOCK, RICE, { present: false });
  await session.load();
  await session.staples.save([...chosen.filter((id) => id !== SALT), TOFU], setUp);
  expect(await live(STOCK)).toEqual({
    [BUTTER]: { present: true, always: true },
    [RICE]: { present: false },
    [SALT]: { present: false },
    [TOFU]: { present: true, always: true },
  });
});

test('Undo of a save goes to the space it was made in', async () => {
  const { session, store, live } = await make();
  const undo = must(await session.staples.save([SALT], []));
  const other = 'd'.repeat(32);
  await store.putSpace({
    id: other,
    secret: 's',
    name: 'Cabin',
    storage: { type: 'device' },
  } as never);
  await session.load();
  await session.choose(other);
  expect(session.state().space?.id).toBe(other);
  expect(await undo()).toBe(true);
  expect(await live(STOCK)).toEqual({ [SALT]: { present: false } });
  expect((await store.readCollection(other, STOCK)).records).toEqual([]);
});

test('"It\'s gone" in a shared space: on the list and out, still a staple; Undo takes both back', async () => {
  const { session, live } = await make(true);
  expect(session.state().space?.deviceOnly).toBe(false);
  await session.staples.save([SALT, RICE], []);
  const done = must(await session.staples.gone(SALT));
  expect(done.onList).toBe(true);
  expect(Object.values(await live('list'))).toMatchObject([
    { name: 'Salt', ingredientId: SALT, origins: [{ kind: 'staple' }] },
  ]);
  expect((await live(STOCK))[SALT]).toMatchObject({ present: false, always: true });
  expect(session.staples.now()).toEqual([
    { id: RICE, state: 'there' },
    { id: SALT, state: 'gone-on-list' },
  ]);
  expect(await done.takeBack()).toBe(true);
  expect(await live('list')).toEqual({});
  expect((await live(STOCK))[SALT]).toEqual({ present: true, always: true });
});

test('a staple bought on the list is there again on the next read', async () => {
  const { session, live, put } = await make(true);
  await session.staples.save([SALT], []);
  await session.staples.gone(SALT);
  const [[key, entry] = ['', {}]] = Object.entries(await live('list'));
  await put('list', key, { ...entry, bought: { at: '2026-12-24T09:00:00.000Z' } });
  await session.load();
  expect(session.staples.now()).toEqual([{ id: SALT, state: 'there' }]);
});

test('"It\'s gone" in a space on this device only writes no list, which no app would show', async () => {
  const { session, live } = await make();
  await session.staples.save([SALT], []);
  const done = must(await session.staples.gone(SALT));
  expect(done.onList).toBe(false);
  expect(await live('list')).toEqual({});
  expect(session.staples.now()).toEqual([{ id: SALT, state: 'gone' }]);
  // Out, it is still set up; by hand it is there again, and Undo makes it gone again.
  expect(session.staples.start().chosen).toEqual([SALT]);
  const back = must(await session.staples.thereAgain(SALT));
  expect(session.staples.now()).toEqual([{ id: SALT, state: 'there' }]);
  expect(await back()).toBe(true);
  expect(session.staples.now()).toEqual([{ id: SALT, state: 'gone' }]);
  expect(await done.takeBack()).toBe(true);
  expect(session.staples.now()).toEqual([{ id: SALT, state: 'there' }]);
});

test('a thing that is there but no staple cannot be gone, and a second tap does nothing', async () => {
  const { session } = await make();
  await session.tick(RICE);
  expect(await session.staples.gone(RICE)).toBeUndefined();
  await session.staples.save([SALT], []);
  await session.staples.gone(SALT);
  expect(await session.staples.gone(SALT)).toBeUndefined();
  expect(session.state().stock.map((item) => item.ref.id)).toEqual([RICE]);
});

test('a search finds the food itself first, by any name; an empty one finds nothing', async () => {
  const { session } = await make();
  expect(session.staples.find('  ')).toEqual([]);
  expect(session.staples.find('salt')[0]).toMatchObject({ id: SALT, name: 'Salt' });
  expect(session.staples.find('Salz').map((food) => food.id)).toContain(SALT);
  expect(session.staples.find('qqqq')).toEqual([]);
});

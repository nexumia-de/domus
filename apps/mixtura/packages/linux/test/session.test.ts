// The session on the real built-in data (the web app's seed assembled from the engine's
// files) and the shared database in memory: what the stock allows, marking, the choice of
// the shown space, what a drink lacks on the shopping list, and that a mark reaches the collection `stock` the way the web app
// writes it. Proves the logic; does not prove GJS or the screens.
import { expect, test, vi } from 'vitest';
import { createMemoryStore, deriveSpace, type Store } from '@nexumia-de/hospes';
import { CATEGORIES, LIST, entriesOf } from '@nexumia-de/list';
import {
  STOCK_COLLECTION,
  buildStockTree,
  drinkCounts,
  matchesSearch,
  viewRows,
} from '@mixtura/app/core';
import { assembleSeed } from '@mixtura/app/seed-assemble.mjs';
import { PREFS, createSession, type SessionOptions } from '../src/session';

const seed = assembleSeed();
const noStorage = (() => {
  throw new Error('no storage in this test');
}) as unknown as SessionOptions['adapter'];

function make(extra: Partial<SessionOptions> = {}) {
  const store = createMemoryStore();
  const kept = new Map<string, string>();
  let tick = 0;
  const session = createSession({
    store,
    seed,
    lang: 'en',
    now: () => new Date(Date.UTC(2026, 10, 21, 9, 0, tick++)).toISOString(),
    prefs: {
      get: (key) => kept.get(key) ?? null,
      set: (key, value) => (kept.set(key, value), true),
    },
    newId: () => `u-${tick++}`,
    names: { home: 'Home', unnamed: 'Unnamed' },
    adapter: noStorage,
    setTimer: () => 0,
    clearTimer: () => undefined,
    ...extra,
  });
  return { session, store, kept };
}

test('a new device gets one space on this device only and no stock', async () => {
  const { session } = make();
  await session.load();
  const state = session.state();
  expect(state.phase).toBe('ready');
  expect(state.spaces).toHaveLength(1);
  expect(state.space?.name).toBe('Home');
  expect(state.space?.deviceOnly).toBe(true);
  expect(state.records.size).toBe(0);
  expect(session.model()?.drinks.length).toBeGreaterThan(300);
  session.stop();
});

test('marking bottles makes drinks makeable, and marking them out takes that back', async () => {
  const { session } = make();
  await session.load();
  const model = session.model();
  expect(model).not.toBeNull();
  const before = session.state().derived?.counts.makeable ?? 0;
  expect(before).toBe(0);
  const done = await session.mark(
    ['gin', 'dry-vermouth', 'sweet-vermouth', 'campari', 'lemon-juice', 'simple-syrup'],
    true,
  );
  expect(done).toHaveLength(6);
  const derived = session.state().derived;
  expect(derived?.counts.makeable).toBeGreaterThan(0);
  // Negroni: gin, Campari and sweet vermouth in equal parts.
  const negroni = model?.drinks.find((d) => d.spec.name === 'Negroni');
  expect(negroni).toBeDefined();
  expect(derived?.states.get(negroni?.spec.id ?? '')?.kind).toBe('makeable');
  await session.mark(['campari'], false);
  expect(session.state().derived?.states.get(negroni?.spec.id ?? '')?.kind).toBe('one');
  session.stop();
});

test('a mark that is already set changes nothing and writes nothing', async () => {
  const { session, store } = make();
  await session.load();
  await session.mark(['gin'], true);
  const space = session.state().space?.id ?? '';
  const first = (await store.readCollection(space, STOCK_COLLECTION)).records;
  expect(await session.mark(['gin'], true)).toEqual([]);
  expect(await session.mark(['vodka'], false)).toEqual([]);
  expect((await store.readCollection(space, STOCK_COLLECTION)).records).toEqual(first);
  session.stop();
});

test('the record is the one the web app writes: a stock value under the ingredient id', async () => {
  const { session, store } = make();
  await session.load();
  await session.mark(['gin'], true);
  const space = session.state().space?.id ?? '';
  const [record] = (await store.readCollection(space, STOCK_COLLECTION)).records;
  expect(record?.key).toBe('gin');
  expect(record?.deleted).not.toBe(true);
  expect(record?.value).toEqual({ present: true });
  session.stop();
});

test('a field another app wrote into the record survives a mark', async () => {
  const { session, store } = make();
  await session.load();
  const space = session.state().space?.id ?? '';
  await store.writeCollection(space, STOCK_COLLECTION, {
    records: [
      {
        key: 'gin',
        updatedAt: '2026-11-20T09:00:00.000Z',
        value: { present: false, culinaNote: 'kept' },
      },
    ],
  });
  await session.load();
  await session.mark(['gin'], true);
  const [record] = (await store.readCollection(space, STOCK_COLLECTION)).records;
  expect(record?.value).toEqual({ present: true, culinaNote: 'kept' });
  session.stop();
});

test('the shown space is the chosen one, and a listener hears every change', async () => {
  const { session, store, kept } = make();
  await session.load();
  const [home] = session.state().spaces;
  await store.putSpace({
    id: 'b'.repeat(32),
    secret: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8',
    name: 'Parents',
    storage: { type: 'github', address: 'me/household', access: { token: 't' } },
  });
  let heard = 0;
  session.subscribe(() => (heard += 1));
  await session.load();
  expect(session.state().spaces).toHaveLength(2);
  // Nothing is marked anywhere: the first shared space is shown.
  expect(session.state().space?.name).toBe('Parents');
  await session.choose(home?.id ?? '');
  expect(kept.get(PREFS.space)).toBe(home?.id);
  expect(session.state().space?.id).toBe(home?.id);
  expect(heard).toBeGreaterThan(1);
  session.stop();
});

test('damaged built-in data says so and still lets the app run', async () => {
  const { session } = make({ seed: { seedVersion: 'x' } });
  await session.load();
  expect(session.model()).toBeNull();
  expect(session.state().phase).toBe('no-seed');
  session.stop();
});

test('on a German device the built-in words are German, ids and drink names are not changed', () => {
  const english = make().session.model();
  const german = make({ lang: 'de' }).session.model();
  if (!english || !german) throw new Error('the built-in data did not load');
  expect(english.ingredientName('lime-juice')).toBe('Lime juice');
  expect(german.ingredientName('lime-juice')).toBe('Limettensaft');
  expect(german.vocabulary.methods.find((m) => m.id === 'shake')?.name).toBe('Schütteln');
  expect(german.vocabulary.glasses.find((g) => g.id === 'wine')?.name).toBe('Weinglas');
  expect(german.drinks.map((d) => [d.spec.id, d.spec.name, d.spec.lines])).toEqual(
    english.drinks.map((d) => [d.spec.id, d.spec.name, d.spec.lines]),
  );
  const roots = buildStockTree(german.tree, new Map(), drinkCounts(german), 'Sonstiges');
  for (const q of ['Limettensaft', 'lime juice']) {
    const { matches } = viewRows(roots, { q, show: 'all', expanded: new Set() });
    expect(matches[0]?.id, q).toBe('lime-juice');
    expect(german.drinks.filter((d) => matchesSearch(d, q)).length, q).toBeGreaterThan(50);
  }
});

test('a storage the app cannot use never breaks marking', async () => {
  const adapter = (() => ({})) as unknown as SessionOptions['adapter'];
  const { session } = make({ adapter });
  await session.load();
  expect(await session.mark(['gin'], true)).toEqual(['gin']);
  session.stop();
});

// What a drink lacks on the shopping list (issue 263). The writer is the web app's
// (packages/app/test/put-on-list.test.ts pins its orderings); here: that the session gives it the
// shown space, the lines of the drink and the words of the language.
const parents = {
  id: 'b'.repeat(32),
  secret: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8',
  name: 'Parents',
  storage: { type: 'github', address: 'me/household', access: { token: 't' } },
} as const;
const entries = async (store: Store, spaceId: string) =>
  entriesOf((await store.readCollection(spaceId, LIST)).records);
/** The toasts, and Undo of the last one. */
const recorder = () => {
  const said: { text: string; undo?: (() => void) | undefined }[] = [];
  return {
    said,
    say: (text: string, undo?: () => void) => void said.push({ text, undo }),
    async undoLast() {
      const count = said.length;
      said.at(-1)?.undo?.();
      await vi.waitFor(() => expect(said.length).toBeGreaterThan(count));
      return said.at(-1)?.text;
    },
  };
};
const negroniOf = (session: ReturnType<typeof make>['session']) => {
  const found = session.model()?.drinks.find((d) => d.spec.name === 'Negroni')?.spec;
  if (!found) throw new Error('no Negroni');
  return found;
};

test('what a drink lacks lands on the list of the shown space; twice stays one entry each; Undo takes it off', async () => {
  const { session, store } = make();
  await session.load();
  const negroni = negroniOf(session);
  expect(session.lacks(negroni.id)).toEqual([]); // Nothing in stock: not known.
  await session.mark(['gin'], true);
  expect(
    session
      .lacks(negroni.id)
      .map((i) => i.id)
      .sort(),
  ).toEqual(['campari', 'sweet-vermouth']);
  const { said, say, undoLast } = recorder();
  await session.putOnList(negroni.id, say);
  const home = session.state().space?.id ?? '';
  const first = await entries(store, home);
  expect(first.map((e) => e.name).sort()).toEqual(['Campari', 'Sweet Vermouth']);
  expect(first.every((e) => e.categoryId === 'alcohol')).toBe(true);
  expect(first[0]?.origins).toEqual([
    { kind: 'recipe', app: 'mixtura', title: 'Negroni', dish: `drink:${negroni.lineageId}` },
  ]);
  await session.putOnList(negroni.id, say);
  expect(await entries(store, home)).toEqual(first);
  expect(said.map((s) => s.text)).toEqual([
    'Put 2 on the shopping list.',
    'All 2 were on the shopping list already.',
  ]);
  expect(await undoLast()).toMatch(/^Taken off the list: /);
  expect(await entries(store, home)).toEqual([]);
  session.stop();
});

test('two spaces: the list of the shown one; Undo goes to the space written', async () => {
  const { session, store } = make();
  await session.load();
  const home = session.state().space?.id ?? '';
  await store.putSpace(parents);
  await session.choose(parents.id);
  await session.mark(['gin', 'campari'], true);
  const { say, undoLast } = recorder();
  await session.putOnList(negroniOf(session).id, say);
  expect((await entries(store, parents.id)).map((e) => e.name)).toEqual(['Sweet Vermouth']);
  expect(await entries(store, home)).toEqual([]);
  await session.choose(home);
  await undoLast();
  expect(await entries(store, parents.id)).toEqual([]);
  session.stop();
});

test('a drink that can be made puts nothing on the list and says nothing', async () => {
  const { session, store } = make();
  await session.load();
  await session.mark(['gin', 'campari', 'sweet-vermouth'], true);
  const { said, say } = recorder();
  await session.putOnList(negroniOf(session).id, say);
  expect(said).toEqual([]);
  expect((await store.readCollection(session.state().space?.id ?? '', LIST)).records).toEqual([]);
  session.stop();
});

test('on a German device names and toasts are German', async () => {
  const { session, store } = make({ lang: 'de' });
  await session.load();
  await session.mark(['gin', 'campari'], true);
  const { said, say } = recorder();
  await session.putOnList(negroniOf(session).id, say);
  expect((await entries(store, session.state().space?.id ?? '')).map((e) => e.name)).toEqual([
    session.model()?.ingredientName('sweet-vermouth'),
  ]);
  expect(said[0]?.text).toBe('1 auf die Einkaufsliste gesetzt.');
  session.stop();
});

test('a hand-over leaves the device by itself: the loop keeps the list and its categories in step beside the stock', async () => {
  // A storage in memory, without etag checks: one device writes it.
  const files = new Map<string, string>();
  const adapter: SessionOptions['adapter'] = () => ({
    read: (path) => {
      const body = files.get(path);
      return Promise.resolve(
        body === undefined
          ? { ok: true, missing: true }
          : { ok: true, missing: false, body, etag: body },
      );
    },
    write: (path, body) => (files.set(path, body), Promise.resolve({ ok: true, etag: body })),
  });
  const timers: (() => void)[] = [];
  const { session, store } = make({ adapter, setTimer: (fn) => timers.push(fn) });
  const { id } = await deriveSpace(parents.secret);
  await store.putSpace({ ...parents, id });
  // The household's own word for a category goes first.
  await store.writeCollection(id, CATEGORIES, {
    records: [
      {
        key: 'pantry',
        updatedAt: '2026-11-20T09:00:00.000Z',
        value: { words: ['Campari'] },
      },
    ],
  });
  await session.load();
  const file = (name: string): string | undefined => files.get(`${id}/${name}.json`);
  await vi.waitFor(() => expect(file('list-categories')).toBeDefined());
  await session.mark(['gin'], true);
  await vi.waitFor(() => expect(session.status(id)?.kind).toBe('in-step'));
  const before = file('list');
  await session.putOnList(negroniOf(session).id, () => undefined);
  expect((await entries(store, id)).find((e) => e.name === 'Campari')?.categoryId).toBe('pantry');
  // The cycle it asked for is the last timer set.
  timers.at(-1)?.();
  await vi.waitFor(() => expect(file('list')).not.toBe(before));
  expect(file('stock')).toBeDefined();
  session.stop();
});

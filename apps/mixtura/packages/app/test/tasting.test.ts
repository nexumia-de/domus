// The household's preferred version and the tasting notes of versions: the records, which
// version a drink opens with, and the writes of the state (docs/tasting.md). The shared database
// is in memory and the sync does nothing: no second device, no real storage.
import { addPerson } from '@nexumia-de/hospes';
import { expect, test } from 'vitest';
import { initialState } from '../src/app-state';
import { createStore } from '../src/state';
import {
  cleanTasting,
  preferredOf,
  shownVersion,
  tastingKey,
  tastingOf,
  TASTING_MAX,
} from '../src/tasting/source';
import {
  canWriteNote,
  invalidateTasting,
  movePreferred,
  notesOf,
  setPreferred,
  tastingState,
  writeNote,
  type TastingContext,
} from '../src/tasting/state';
import { putSpace, sharedStore, stockData } from './helpers';

const at = '2026-11-30T12:00:00.000Z';
const later = '2026-11-30T13:00:00.000Z';

test('the mark is one record per drink; deleted, foreign and malformed records are skipped', () => {
  const marks = preferredOf([
    { key: 'negroni', updatedAt: at, value: { specId: 'negroni-2', x: 1 } },
    { key: 'daiquiri', updatedAt: at, deleted: true },
    { key: 'sour', updatedAt: at, value: { specId: 3 } },
    { key: 'gimlet', updatedAt: at, value: null },
    { key: 'fizz', updatedAt: at, value: { specId: '' } },
  ]);
  expect([...marks]).toEqual([['negroni', 'negroni-2']]);
});

test('a note is one record per person and version, oldest first; bad records are skipped', () => {
  const notes = tastingOf([
    { key: tastingKey('ben', 'v2'), updatedAt: later, value: { text: 'less lime' } },
    { key: tastingKey('anna', 'v2'), updatedAt: at, value: { text: '  too   sour ' } },
    { key: tastingKey('anna', 'seed/with-slash'), updatedAt: at, value: { text: 'fine' } },
    { key: tastingKey('anna', 'v1'), updatedAt: at, deleted: true },
    { key: tastingKey('ben', 'v1'), updatedAt: at, value: { text: '   ' } },
    { key: 'cleo/v1', updatedAt: at, value: { text: 5 } },
    { key: 'noslash', updatedAt: at, value: { text: 'x' } },
    { key: 'dan/', updatedAt: at, value: { text: 'x' } },
  ]);
  expect([...notes.keys()].sort()).toEqual(['seed/with-slash', 'v2']);
  expect(notes.get('v2')).toEqual([
    { personId: 'anna', text: 'too sour', at },
    { personId: 'ben', text: 'less lime', at: later },
  ]);
});

test('a note is cleaned and cut to its length; an empty one is none', () => {
  expect(cleanTasting('  a\n b ')).toBe('a b');
  expect(cleanTasting(' \n ')).toBeUndefined();
  expect(cleanTasting('x'.repeat(TASTING_MAX + 20))).toHaveLength(TASTING_MAX);
});

test('a drink opens with the preferred version, else with the newest', () => {
  const versions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  expect(shownVersion(versions, 'b')?.id).toBe('b');
  expect(shownVersion(versions, undefined)?.id).toBe('c');
  expect(shownVersion(versions, 'gone')?.id).toBe('c');
  expect(shownVersion([], 'a')).toBeUndefined();
});

async function setup(shared = false) {
  const store = sharedStore();
  const data = stockData(null, store);
  const app = createStore({ ...initialState('#/drinks', { theme: 'system', units: 'metric' }) });
  app.set({ storage: { kind: 'ready' } } as never);
  await putSpace(
    store,
    'home',
    'Home',
    shared ? { type: 'webdav', address: 'https://x.example/dav' } : undefined,
  );
  invalidateTasting(app); // the state keeps one cache for the whole app
  const context: TastingContext = { state: app.get(), store: app, data };
  return { store, data, app, context };
}

/**
 * Starts the state's read of the shared database and waits for that read: it bumps `stockRev` when
 * it is done (issue 123; a fixed sleep failed on a busy machine, and waiting for `ready` would pass
 * at once on the previous state, which a re-read keeps showing). Every call follows a write or
 * `setup`, which invalidate the cache, so a read is started each time; one that is not would hang
 * until the test's timeout.
 */
async function loaded(setupResult: Awaited<ReturnType<typeof setup>>) {
  const { app, data } = setupResult;
  const before = app.get().stockRev;
  const read = new Promise<void>((resolve) => {
    const stop = app.subscribe((now) => {
      if (now.stockRev > before) {
        stop();
        resolve();
      }
    });
  });
  tastingState({ state: app.get(), store: app, data });
  await read;
  return tastingState({ state: app.get(), store: app, data });
}

test('the mark is set, moved by another write and cleared; it needs no person', async () => {
  const s = await setup(true);
  await setPreferred(s.context, 'negroni', 'negroni-2', () => at);
  let state = await loaded(s);
  expect(state.kind === 'ready' && state.preferred.get('negroni')).toBe('negroni-2');
  await setPreferred(s.context, 'negroni', 'negroni-3', () => later);
  state = await loaded(s);
  expect(state.kind === 'ready' && state.preferred.get('negroni')).toBe('negroni-3');
  await setPreferred(s.context, 'negroni', undefined, () => '2026-11-30T14:00:00.000Z');
  state = await loaded(s);
  expect(state.kind === 'ready' && state.preferred.has('negroni')).toBe(false);
});

test('a restored version takes the mark only from the version it copies', async () => {
  const s = await setup();
  await setPreferred(s.context, 'negroni', 'v2', () => at);
  await movePreferred(s.context, 'negroni', 'v1', 'v4', () => later);
  let state = await loaded(s);
  expect(state.kind === 'ready' && state.preferred.get('negroni')).toBe('v2');
  await movePreferred(s.context, 'negroni', 'v2', 'v4', () => '2026-11-30T14:00:00.000Z');
  state = await loaded(s);
  expect(state.kind === 'ready' && state.preferred.get('negroni')).toBe('v4');
  await movePreferred(s.context, 'daiquiri', 'v1', 'v2', () => '2026-11-30T15:00:00.000Z');
  state = await loaded(s);
  expect(state.kind === 'ready' && state.preferred.has('daiquiri')).toBe(false);
});

test('in a space on this device only the first note makes the person "Me"', async () => {
  const s = await setup();
  expect(await writeNote(s.context, 'v2', ' too sour, less lime ', () => at)).toBe(true);
  const state = await loaded(s);
  expect(canWriteNote(state)).toBe(true);
  expect(notesOf(state, 'v2')).toEqual([
    { author: 'Me', text: 'too sour, less lime', at: expect.any(String), mine: true },
  ]);
  expect(notesOf(state, 'v1')).toEqual([]);
  expect(await writeNote(s.context, 'v2', '', () => later)).toBe(true);
  expect(notesOf(await loaded(s), 'v2')).toEqual([]);
});

test('in a shared space a note needs the person the Household app chose; authors are named', async () => {
  const s = await setup(true);
  expect(await writeNote(s.context, 'v2', 'good', () => at)).toBe(false);
  let state = await loaded(s);
  expect(canWriteNote(state)).toBe(false);
  expect(notesOf(state, 'v2')).toEqual([]);
  const anna = await addPerson('home', 'Anna', { store: s.store, now: () => at });
  const ben = await addPerson('home', 'Ben', { store: s.store, now: () => at }, false);
  if (!anna || !ben) throw new Error('persons were not added');
  expect(await writeNote(s.context, 'v2', 'too sour', () => later)).toBe(true);
  // Ben's note was written from another device under his id.
  await s.store.changeRecords('home', 'tasting', (cur) => ({
    ...cur,
    records: [
      ...cur.records,
      {
        key: tastingKey(ben.id, 'v2'),
        updatedAt: '2026-11-30T14:00:00.000Z',
        value: { text: 'less lime' },
      },
    ],
  }));
  state = await loaded(s);
  expect(notesOf(state, 'v2').map((n) => [n.author, n.text, n.mine])).toEqual([
    ['Anna', 'too sour', true],
    ['Ben', 'less lime', false],
  ]);
});

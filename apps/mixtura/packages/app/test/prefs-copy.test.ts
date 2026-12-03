import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { initialState } from '../src/app-state';
import { connect, type Connection } from '../src/data';
import { LEGACY_KEY, loadPrefs } from '../src/prefs';
import { createStore } from '../src/state';

// The copy of the theme and units that theme-init.ts reads before first paint
// (docs/store.md): it must hold the store's values after every start, not only
// after a change. localStorage and the database are in memory; the seed does not
// load (no server), which the app survives.

const COPY = 'mixtura.prefs-copy';
const items = new Map<string, string>();
const connections: Connection[] = [];

beforeEach(() => {
  items.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  });
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
});
afterEach(() => {
  for (const connection of connections.splice(0)) connection.data.local()?.close();
  vi.unstubAllGlobals();
});

async function start() {
  const app = createStore(initialState('#/drinks', loadPrefs()));
  const connection = connect(app);
  connections.push(connection);
  await connection.ready;
  return { app, connection };
}

test('the start that migrates the old preferences writes the copy and removes the old key', async () => {
  items.set(LEGACY_KEY, JSON.stringify({ theme: 'dark', units: 'imperial' }));
  const { app } = await start();
  expect(app.get().theme).toBe('dark');
  expect(JSON.parse(items.get(COPY) ?? 'null')).toEqual({ theme: 'dark', units: 'imperial' });
  expect(items.has(LEGACY_KEY)).toBe(false);
  // The next start finds the theme before the store has opened.
  expect(loadPrefs()).toEqual({ theme: 'dark', units: 'imperial' });
});

// Passes without the start's write too: the state changes from the defaults, so the
// subscriber writes the copy. Kept as the neighbouring case.
test('a start whose store holds a theme but whose copy is missing writes the copy again', async () => {
  items.set(LEGACY_KEY, JSON.stringify({ theme: 'light', units: 'us' }));
  await start();
  items.delete(COPY);
  await start();
  expect(JSON.parse(items.get(COPY) ?? 'null')).toEqual({ theme: 'light', units: 'us' });
});

test('a start that finds nothing stored writes the defaults', async () => {
  await start();
  expect(JSON.parse(items.get(COPY) ?? 'null')).toEqual({ theme: 'system', units: 'metric' });
});

test('a change of the theme writes only theme and units to the copy', async () => {
  const { app } = await start();
  app.set({ theme: 'dark' });
  expect(JSON.parse(items.get(COPY) ?? 'null')).toEqual({ theme: 'dark', units: 'metric' });
});

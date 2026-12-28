// A write of the stock that fails says why in the app's language, not in the browser's words. What
// this does not prove: the failure is thrown by a fake store in memory; no real browser ran out of
// room, and the toast itself is replaced by a recorder.
import { afterEach, expect, test, vi } from 'vitest';
import { initialState } from '../src/app-state';
import { createStore } from '../src/state';
import type { LocalStore } from '../src/store';
import type { Store as SharedStore } from '@nexumia-de/hospes';
import { openFresh, putSpace, sharedStore, stockData, untilStockReady } from './helpers';

const said = vi.hoisted((): string[] => []);
vi.mock('../src/shell/frame', () => ({ say: (text: string) => void said.push(text) }));

const full = () =>
  Promise.reject(new DOMException('The quota was exceeded.', 'QuotaExceededError'));

/** The stock on a device with this language, read and ready. */
async function page(language: string, local: LocalStore, shared: SharedStore) {
  vi.stubGlobal('navigator', { languages: [language] });
  vi.resetModules();
  const [state, spaces] = await Promise.all([
    import('../src/stock/state'),
    import('../src/stock/spaces-actions'),
  ]);
  const store = createStore({
    ...initialState('#/stock', { theme: 'system', units: 'metric' }),
    seed: { kind: 'ready' as const },
    storage: { kind: 'ready' as const },
  });
  const ctx = {
    get state() {
      return store.get();
    },
    store,
    data: stockData(local, shared),
    pending: null,
  };
  state.stockState(ctx);
  await untilStockReady(() => state.stockState(ctx));
  return { ...state, ...spaces, ctx };
}

afterEach(() => {
  said.length = 0;
  vi.unstubAllGlobals();
  vi.resetModules();
});

test.each([
  ['de-DE', 'Nicht gespeichert. Der Speicher des Geräts ist voll'],
  ['en-GB', 'Not saved. The quota was exceeded.'],
])('a mark that cannot be stored says why (%s)', async (language, text) => {
  const shared = { ...sharedStore(), changeRecords: full } as SharedStore;
  const app = await page(language, await openFresh(), shared);
  app.changeStock(app.ctx, [{ id: 'gin', next: app.withPresent(new Map(), 'gin', true) }]);
  await app.stockWrites();
  expect(said).toEqual([text]);
});

test.each([
  ['de-DE', 'Nicht gespeichert. Der Speicher des Geräts ist voll'],
  ['en-GB', 'Not saved. The quota was exceeded.'],
])('a choice of spaces that cannot be stored says why (%s)', async (language, text) => {
  const shared = sharedStore();
  // New entries go to the first by name, so the other one can be unticked.
  await putSpace(shared, 'cabin', 'Cabin');
  const home = await putSpace(shared, 'home', 'Home');
  const local = await openFresh();
  const app = await page(language, local, shared);
  vi.spyOn(local.settings, 'set').mockImplementation(full);
  expect(app.tickSpace(app.ctx, home)).toBeNull();
  await app.stockWrites();
  expect(said).toEqual([text]);
});

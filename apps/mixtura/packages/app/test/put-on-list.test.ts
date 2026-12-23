// From a drink and from Buy Next to the shopping list (src/shopping/): what lands in the
// collection `list` of the space new stock goes to, read back with the shared `entriesOf`, as
// Emptio reads it, and what the toast says and takes back. What this does not prove: the shared
// database is the memory store, never a browser's with two real tabs; the toast is a recorder (the
// real one: e2e/shopping-list.mjs); Emptio's screens are not run (scripts/site-e2e.mjs).
import { localChange, type Store as SharedStore } from '@nexumia-de/hospes';
import { CATEGORIES, LIST, entriesOf } from '@nexumia-de/list';
import { beforeEach, expect, test, vi } from 'vitest';
import { initialState } from '../src/app-state';
import { buyNextLine, drinkLines } from '../src/shopping/lines';
import { listSpace, putOnList } from '../src/shopping/put-on-list';
import { createStore } from '../src/state';
import { chooseEntry } from '../src/stock/spaces-actions';
import { stockState, stockWrites } from '../src/stock/state';
import { onSpaceWritten } from '../src/stock/written';
import { fixtureModel } from './browse-fixture';
import { openFresh, putSpace, sharedStore, stockData, untilStockReady } from './helpers';

const said = vi.hoisted(() => [] as { text: string; undo?: () => void }[]);
vi.mock('../src/shell/frame', () => ({
  say: (text: string, undo?: () => void) => void said.push({ text, ...(undo && { undo }) }),
}));
beforeEach(() => void said.splice(0));

const model = fixtureModel();
const NEGRONI = { lineageId: 'negroni', name: 'Negroni' };
const gin = { id: 'gin', name: 'Gin' };
const lime = { id: 'lime', name: 'Lime Juice' };

const open = async (shared: SharedStore = sharedStore(), spaces: [string, string][] = []) => {
  for (const [id, name] of spaces) await putSpace(shared, id, name);
  const local = await openFresh();
  const state = { ...initialState('#/stock', { theme: 'system', units: 'metric' }) };
  state.seed = { kind: 'ready' };
  state.storage = { kind: 'ready' };
  const store = createStore(state);
  let t = Date.parse('2026-12-23T08:00:00Z');
  const context = {
    state,
    store,
    data: stockData(local, shared),
    now: () => new Date((t += 1000)).toISOString(),
    pending: null,
  };
  await untilStockReady(() => stockState(context));
  const ready = () => {
    const s = stockState(context);
    if (s.kind !== 'ready') throw new Error('stock not ready');
    return s;
  };
  const list = async (spaceId = ready().selection.entry) =>
    entriesOf((await shared.readCollection(spaceId, LIST)).records);
  return { context, shared, ready, list };
};
const undoLast = async (): Promise<string | undefined> => {
  const count = said.length;
  said.at(-1)?.undo?.();
  await vi.waitFor(() => expect(said.length).toBeGreaterThan(count));
  return said.at(-1)?.text;
};

test('what a drink lacks lands on the list as entries Emptio reads, and Undo takes it off', async () => {
  const { context, list, ready } = await open();
  const written: string[] = [];
  const stop = onSpaceWritten((id) => written.push(id));
  await putOnList(context, drinkLines(model, [gin, lime], NEGRONI));
  expect(
    (await list()).map(({ name, amount, ingredientId, priority, origins }) => ({
      name,
      amount,
      ingredientId,
      priority,
      origins,
    })),
  ).toEqual(
    ['Gin', 'Lime Juice'].map((name) => ({
      name,
      amount: undefined,
      ingredientId: undefined,
      priority: 'soon',
      origins: [{ kind: 'recipe', app: 'mixtura', title: 'Negroni', dish: 'drink:negroni' }],
    })),
  );
  expect(said.at(-1)?.text).toBe('Put 2 on the shopping list.');
  expect(await undoLast()).toBe('Taken off the list: Gin; Lime Juice.');
  expect(await list()).toEqual([]);
  stop();
  // The hand-over and its Undo each ask for a cycle of that space.
  expect(written).toEqual([ready().selection.entry, ready().selection.entry]);
});

test('a bottle from Buy Next twice is one entry; the second toast keeps the Undo of the first', async () => {
  const { context, list } = await open();
  const line = buyNextLine(model, gin, 'Buy Next');
  await Promise.all([putOnList(context, [line]), putOnList(context, [line])]);
  expect(said.map((s) => s.text)).toEqual([
    'Put 1 on the shopping list.',
    'Gin: on the shopping list already.',
  ]);
  expect(await list()).toHaveLength(1);
  expect(await undoLast()).toBe('Taken off the list: Gin.');
  expect(await list()).toEqual([]);
});

test('what is on the list already is raised, not doubled, and Undo puts it back as it was', async () => {
  const { context, shared, list, ready } = await open();
  const typed = {
    name: 'gin',
    categoryId: 'alcohol',
    priority: 'sometime',
    addedAt: '2026-12-20T08:00:00.000Z',
    origins: [{ kind: 'typed' }],
  };
  await localChange(shared, ready().selection.entry, LIST, context.now, () => ({
    put: [{ key: 'typed', value: typed }],
  }));
  await putOnList(context, [buyNextLine(model, gin, 'Buy Next')]);
  expect(said.at(-1)?.text).toBe('Put 1 on the shopping list, added to an entry already there.');
  expect(await list()).toMatchObject([{ id: 'typed', name: 'gin', priority: 'soon' }]);
  // A drink that lacks it too joins the same entry with its own origin.
  await putOnList(context, drinkLines(model, [gin], NEGRONI));
  expect((await list())[0]?.origins).toHaveLength(3);
  expect(await undoLast()).toBe('Back as before: Gin.');
  expect((await list())[0]?.origins).toHaveLength(2);
});

test('an entry ticked in Emptio before Undo is left', async () => {
  const { context, shared, list, ready } = await open();
  await putOnList(context, [buyNextLine(model, gin, 'Buy Next')]);
  await localChange(shared, ready().selection.entry, LIST, context.now, (records) => ({
    put: records.map(({ key, value }) => ({
      key,
      value: { ...(value as object), bought: { at: '2026-12-23T09:00:00.000Z' } },
    })),
  }));
  expect(await undoLast()).toBe(
    'Nothing was taken back. Left on the list, ticked or changed since: Gin.',
  );
  expect(await list()).toHaveLength(1);
});

test('two spaces: the list of the space new stock goes to, named; Undo stays with the space written', async () => {
  const { context, list, ready } = await open(sharedStore(), [
    ['a', 'Home'],
    ['b', 'Garden'],
  ]);
  chooseEntry(context, 'b');
  await stockWrites();
  expect(listSpace(ready().selection)).toBe('Garden');
  await putOnList(context, [buyNextLine(model, gin, 'Buy Next')]);
  expect([(await list('a')).length, (await list('b')).length]).toEqual([0, 1]);
  chooseEntry(context, 'a');
  await undoLast();
  expect([(await list('a')).length, (await list('b')).length]).toEqual([0, 0]);
});

test('with one space no space is named', async () => {
  const { ready } = await open();
  expect(listSpace(ready().selection)).toBeUndefined();
});

test('the category: alcohol for what has alcohol, but the household’s own word goes first', async () => {
  const { context, shared, list, ready } = await open();
  const orange = { id: 'gin', name: 'Orange Bitters' };
  await putOnList(context, [buyNextLine(model, orange, 'Buy Next')]);
  expect((await list())[0]?.categoryId).toBe('alcohol');
  await localChange(shared, ready().selection.entry, CATEGORIES, context.now, () => ({
    put: [{ key: 'pantry', value: { words: ['Campari'] } }],
  }));
  await putOnList(context, [buyNextLine(model, { id: 'gin', name: 'Campari' }, 'Buy Next')]);
  expect((await list()).find((e) => e.name === 'Campari')?.categoryId).toBe('pantry');
});

test('a list that cannot be written: nothing is put on it, and that is said', async () => {
  const shared = sharedStore();
  const { context, list } = await open(shared);
  const failing = vi.spyOn(shared, 'changeRecords').mockRejectedValue(new Error('full'));
  await putOnList(context, [buyNextLine(model, gin, 'Buy Next')]);
  expect(said).toEqual([
    { text: 'The shopping list could not be written. Nothing was put on it.' },
  ]);
  failing.mockRestore();
  expect(await list()).toEqual([]);
  // Undo refused: said, and offered again.
  await putOnList(context, [buyNextLine(model, gin, 'Buy Next')]);
  const again = vi.spyOn(shared, 'changeRecords').mockRejectedValue(new Error('full'));
  expect(await undoLast()).toBe('The shopping list could not be written. Nothing was taken back.');
  again.mockRestore();
  expect(await undoLast()).toBe('Taken off the list: Gin.');
});

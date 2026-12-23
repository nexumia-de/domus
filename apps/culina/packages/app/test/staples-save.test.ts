// "Save staples" (src/screens/stock/staples-save.ts) and its one Undo, with two spaces on the device:
// every kind of write of a save (a new staple, a thing there that becomes one, a bare staple
// unticked, one with an amount that stops being one) is taken back in the space it was made in,
// also when another space, with the same things in it, is used by then (issue 242). Not proved here:
// the shared database is the host's memory store and the clock is injected; the choice is made in
// this process, not in a second tab; the toast and its button (e2e/stock-undo-space.mjs).
import { createMemoryStore, localChange, type Store as SharedStore } from '@nexumia-de/hospes';
import { expect, test } from 'vitest';
import { chooseStockSpace, listIngredients, stockSpaces } from '../src/notebook';
import { state } from '../src/notebook/state';
import { saveStaples } from '../src/screens/stock/staples-save';
import type { IngredientRecord } from '../src/records';
import { must } from './must';
import { liveStock, NOW, startWithStock } from './stock-helpers';

const CABIN = { id: 'c'.repeat(32), secret: 's', name: 'Cabin', storage: { type: 'device' } };
const usedId = (): string => must(stockSpaces().used).id;

const put = (shared: SharedStore, spaceId: string, records: Record<string, unknown>) =>
  localChange(
    shared,
    spaceId,
    'stock',
    () => NOW,
    () => ({ put: Object.entries(records).map(([key, value]) => ({ key, value })) }),
  );

/** Home in use with one thing of each kind, Cabin beside it; saved, with what Home held before. */
const savedInHome = async () => {
  const { shared } = await startWithStock({ shared: createMemoryStore() });
  const home = usedId();
  const [fresh, there, bare, detailed] = listIngredients().map((i) => i.id);
  const ids = { fresh: must(fresh), there: must(there), bare: must(bare), rich: must(detailed) };
  const before = {
    [ids.there]: { present: true, storage: 'fridge' },
    [ids.bare]: { present: true, always: true },
    [ids.rich]: { present: true, always: true, storage: 'freezer' },
  };
  await put(shared, home, before);
  await shared.putSpace(CABIN as never);
  await state.stockSpace?.load();
  const done = await saveStaples(new Set([ids.fresh, ids.there]), new Map());
  if (!done.ok) throw new Error('save');
  expect(await liveStock(shared, home)).toEqual({
    [ids.fresh]: { present: true, always: true },
    [ids.there]: { present: true, always: true, storage: 'fridge' },
    [ids.bare]: { present: false },
    [ids.rich]: { present: true, storage: 'freezer' },
  });
  return {
    shared,
    home,
    ids,
    undo: done.undo,
    undone: { ...before, [ids.fresh]: { present: false } },
  };
};

test('Undo takes the whole save back in one space', async () => {
  const { shared, home, undo, undone } = await savedInHome();
  expect(await undo()).toEqual({ ok: true });
  expect(await liveStock(shared, home)).toEqual(undone);
});

/** Cabin holds the same things, so a step that went there would show. */
const sameInCabin = async (shared: SharedStore, ids: Record<string, string>) => {
  const cabin = Object.fromEntries(
    Object.values(ids).map((id) => [id, { present: true, note: id }]),
  );
  await put(shared, CABIN.id, cabin);
  return cabin;
};

test('Undo writes to the space the staples were saved in, whichever is used by then', async () => {
  const { shared, home, ids, undo, undone } = await savedInHome();
  const cabin = await sameInCabin(shared, ids);
  await chooseStockSpace(CABIN.id);
  expect(usedId()).toBe(CABIN.id);
  expect(await undo()).toEqual({ ok: true });
  expect(await liveStock(shared, CABIN.id)).toEqual(cabin);
  expect(await liveStock(shared, home)).toEqual(undone);
});

test('the space has left the device before Undo: it says so and writes nothing elsewhere', async () => {
  const { shared, home, ids, undo } = await savedInHome();
  const cabin = await sameInCabin(shared, ids);
  await shared.removeSpace(home);
  await chooseStockSpace(CABIN.id);
  expect(await undo()).toMatchObject({ ok: false, error: { code: 'unavailable' } });
  expect(await liveStock(shared, CABIN.id)).toEqual(cabin);
});

test('another space is chosen while the save is written: the whole save stays in one space', async () => {
  const { shared } = await startWithStock({ shared: createMemoryStore() });
  const home = usedId();
  const ids = listIngredients()
    .map((i) => i.id)
    .slice(0, 4);
  await shared.putSpace(CABIN as never);
  await state.stockSpace?.load();
  const saving = saveStaples(new Set(ids), new Map());
  await chooseStockSpace(CABIN.id);
  expect((await saving).ok).toBe(true);
  expect(usedId()).toBe(CABIN.id);
  expect(Object.keys(await liveStock(shared, home)).sort()).toEqual([...ids].sort());
  expect(await liveStock(shared, CABIN.id)).toEqual({});
});

test('another space is chosen while new foods are copied into the notebook: Home is saved, Cabin stays', async () => {
  const { shared } = await startWithStock({ shared: createMemoryStore() });
  const home = usedId();
  const like = must(listIngredients()[0]);
  const salt = must(listIngredients()[1]).id;
  const food: IngredientRecord = { ...like, id: 'new-food' };
  const always = { present: true, always: true };
  await put(shared, home, { [salt]: always });
  await shared.putSpace(CABIN as never);
  await put(shared, CABIN.id, { [salt]: always });
  await state.stockSpace?.load();
  // The copy of the food into the notebook waits until Cabin is chosen.
  const store = must(state.store);
  const write = store.put.bind(store);
  store.put = async (...args: Parameters<typeof write>) => {
    await chooseStockSpace(CABIN.id);
    return write(...args);
  };
  expect((await saveStaples(new Set([food.id]), new Map([[food.id, food]]))).ok).toBe(true);
  expect(usedId()).toBe(CABIN.id);
  expect(await liveStock(shared, home)).toEqual({
    [salt]: { present: false },
    [food.id]: always,
  });
  expect(await liveStock(shared, CABIN.id)).toEqual({ [salt]: always });
});

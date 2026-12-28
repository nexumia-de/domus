// A staple that is gone goes on the shopping list and comes back when bought (issue 40): the pure
// rule (`returning`, `outStaples`), the decisions on the stored record (`goneEdit`, `returnEdit`,
// `untickEdit`), and the whole through the notebook on a shared database in memory: "it's gone"
// writes the list and the stock, Undo takes both back, a bought entry brings the staple back on the
// next read, and the unlucky orderings of docs/stock-orderings.md. What this does not prove: the
// shared database is the host's memory store, not IndexedDB; Emptio is not run (its tick is the
// write of `bought` made here by hand); the clock is injected; two devices are not run here (the
// rows say so).
import { createMemoryStore, localChange, type Store } from '@nexumia-de/hospes';
import { LIST, entriesOf } from '@nexumia-de/list';
import { describe, expect, test } from 'vitest';
import {
  bringStapleBack,
  listGoneStaples,
  listStock,
  markGone,
  restoreStock,
  stockSpaces,
  tick,
  untick,
} from '../src/notebook';
import { staplesSetUp } from '../src/dishes/without-shopping';
import { state } from '../src/notebook/state';
import { goneListing } from '../src/shared-list/gone';
import { goneEdit, returnEdit, untickEdit, type SyncRecord } from '../src/shared-stock/edits';
import { outStaples, returning } from '../src/stock/gone-staples';
import { must } from './must';
import { liveStock, startWithStock } from './stock-helpers';

const CARROT = { kind: 'ingredient', id: 'carrot' } as const;
const ONION = { kind: 'ingredient', id: 'onion' } as const;
/** The result of a write that must have worked. */
const worked = <T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> => {
  if (!result.ok) throw new Error('the write was refused');
  return result as Extract<T, { ok: true }>;
};
const usedId = (): string => must(stockSpaces().used).id;

const rec = (key: string, value: unknown): SyncRecord => ({ key, updatedAt: 'x', value });
const entry = (key: string, extra: Record<string, unknown> = {}): SyncRecord =>
  rec(key, {
    name: 'Carrot',
    ingredientId: 'carrot',
    categoryId: 'other',
    priority: 'soon',
    addedAt: '2026-12-02T08:00:00.000Z',
    origins: [{ kind: 'staple' }],
    ...extra,
  });
const OUT = { present: false, always: true, goneAt: '2026-12-02T10:00:00.000Z' };
const bought = (at: string): Record<string, unknown> => ({ bought: { at } });

describe('the pure rule', () => {
  test('bought after it went out: back; bought before, or at the same moment: stays out', () => {
    const stock = [rec('carrot', OUT)];
    const back = (at: string) => returning(stock, [entry('e1', bought(at))]);
    expect(back('2026-12-02T10:00:01.000Z')).toEqual([
      { key: 'carrot', boughtAt: '2026-12-02T10:00:01.000Z' },
    ]);
    expect(back('2026-12-02T09:59:59.000Z')).toEqual([]);
    expect(back('2026-12-02T10:00:00.000Z')).toEqual([]);
  });

  test('times are compared as times, not as text (a second with and without milliseconds)', () => {
    const stock = [rec('carrot', { ...OUT, goneAt: '2026-12-02T10:00:00.500Z' })];
    expect(returning(stock, [entry('e1', bought('2026-12-02T10:00:00Z'))])).toEqual([]);
    expect(returning(stock, [entry('e1', bought('2026-12-02T10:00:01Z'))])).toHaveLength(1);
  });

  test('no entry, an open entry, an entry of another ingredient: stays out', () => {
    const stock = [rec('carrot', OUT)];
    expect(returning(stock, [])).toEqual([]);
    expect(returning(stock, [entry('e1')])).toEqual([]);
    const other = entry('e2', { ingredientId: 'leek', ...bought('2026-12-03T00:00:00.000Z') });
    expect(returning(stock, [other])).toEqual([]);
  });

  test('the latest purchase is the one named; a staple that is there is not looked at', () => {
    const stock = [rec('carrot', OUT), rec('leek', { present: true, always: true })];
    const list = [
      entry('e1', bought('2026-12-03T00:00:00.000Z')),
      entry('e2', bought('2026-12-05T00:00:00.000Z')),
      entry('e3', { ingredientId: 'leek', ...bought('2026-12-05T00:00:00.000Z') }),
    ];
    expect(returning(stock, list)).toEqual([
      { key: 'carrot', boughtAt: '2026-12-05T00:00:00.000Z' },
    ]);
  });

  test('a staple out with no valid time is never brought back by a purchase', () => {
    const stock = [rec('carrot', { present: false, always: true })];
    expect(returning(stock, [entry('e1', bought('2026-12-03T00:00:00.000Z'))])).toEqual([]);
    expect(outStaples(stock, [])).toEqual([{ key: 'carrot', onList: false }]);
  });

  test('out staples say whether an open entry is on the list; removed and bought ones do not count', () => {
    const stock = [rec('carrot', OUT), rec('leek', { ...OUT }), rec('gone', { present: false })];
    const list = [
      entry('e1'),
      entry('e2', { ingredientId: 'leek', ...bought('2026-12-03T00:00:00.000Z') }),
      { key: 'e3', updatedAt: 'x', deleted: true as const },
    ];
    expect(outStaples(stock, list).map((s) => [s.key, s.onList])).toEqual([
      ['carrot', true],
      ['leek', false],
    ]);
  });
});

describe('the decisions on the stored record', () => {
  const THERE = { present: true, always: true, amount: { value: 1, unit: 'count' }, mixtura: 'x' };

  test('gone keeps the staple, drops its detail and keeps another app’s fields', () => {
    const done = goneEdit([rec('carrot', THERE)], 'carrot', '2026-12-02T10:00:00.000Z');
    expect('outcome' in done && done.edit.put?.[0]?.value).toEqual({
      present: false,
      mixtura: 'x',
      always: true,
      goneAt: '2026-12-02T10:00:00.000Z',
    });
  });

  test('a thing in batches is gone as a whole, also when only a later batch says "always there"', () => {
    const batches = { present: true, note: 'a', batches: [{ always: true }] };
    const done = goneEdit([rec('carrot', batches)], 'carrot', '2026-12-02T10:00:00.000Z');
    expect('outcome' in done && done.edit.put?.[0]?.value).toEqual(OUT);
  });

  test('gone does nothing to what is no staple or is not there (another device was first)', () => {
    const at = '2026-12-02T10:00:00.000Z';
    for (const value of [{ present: true }, OUT, { present: false }, undefined]) {
      const done = goneEdit(value === undefined ? [] : [rec('carrot', value)], 'carrot', at);
      expect('missing' in done).toBe(true);
      expect(done.edit).toEqual({});
    }
  });

  test('back when bought writes a staple that is there, with no time and no detail', () => {
    const done = returnEdit(
      [rec('carrot', { ...OUT, mixtura: 'x' })],
      'carrot',
      '2026-12-03T00:00:00Z',
    );
    expect('outcome' in done && done.outcome).toBe(true);
    expect(done.edit.put?.[0]?.value).toEqual({ present: true, mixtura: 'x', always: true });
  });

  test('back when bought leaves a staple that came back, went out later, or was unticked', () => {
    const at = '2026-12-03T00:00:00Z';
    const there = rec('carrot', { present: true, always: true });
    const later = rec('carrot', { ...OUT, goneAt: '2026-12-04T00:00:00.000Z' });
    const unticked = rec('carrot', { present: false });
    for (const r of [there, later, unticked]) {
      const done = returnEdit([r], 'carrot', at);
      expect('outcome' in done && done.outcome).toBe(false);
      expect(done.edit).toEqual({});
    }
  });

  test('unticking a staple that is out stops it being a staple; unticking nothing is missing', () => {
    const done = untickEdit([rec('carrot', { ...OUT, mixtura: 'x' })], 'carrot');
    expect('outcome' in done && done.edit.put?.[0]?.value).toEqual({
      present: false,
      mixtura: 'x',
    });
    expect('missing' in untickEdit([rec('carrot', { present: false })], 'carrot')).toBe(true);
  });
});

/** The list as Emptio would show it, read from the shared database. */
const listOf = async (shared: Store) =>
  entriesOf((await shared.readCollection(usedId(), LIST)).records);

/** What a tick in Emptio writes: `bought` on the entry, with the time. */
const buyInEmptio = (shared: Store, key: string, at: string) =>
  localChange(
    shared,
    usedId(),
    LIST,
    () => '2026-12-09T00:00:00.000Z',
    (records) => {
      const value = records.find((r) => r.key === key)?.value as Record<string, unknown>;
      return { put: [{ key, value: { ...value, bought: { at } } }] };
    },
  );

/** A clock the test moves. */
const clock = (start: string) => {
  let t = Date.parse(start);
  return {
    now: () => new Date(t).toISOString(),
    later: (seconds: number) => void (t += seconds * 1000),
  };
};

const setUp = async (options: { shared?: Store } = {}) => {
  const time = clock('2026-12-02T10:00:00.000Z');
  const { shared } = await startWithStock({ ...options, now: time.now });
  await tick(CARROT, true);
  return { shared, time };
};

describe('it is gone', () => {
  test('puts the staple on the list as one entry with no amount, and takes it out of the stock', async () => {
    const { shared } = await setUp();
    const done = await markGone(CARROT, goneListing);
    expect(done.ok).toBe(true);
    const [only, ...rest] = await listOf(shared);
    expect(rest).toEqual([]);
    expect(only).toMatchObject({
      name: 'Carrot',
      ingredientId: 'carrot',
      origins: [{ kind: 'staple' }],
    });
    expect(only?.amount).toBeUndefined();
    expect(await liveStock(shared, usedId())).toEqual({
      carrot: { present: false, always: true, goneAt: '2026-12-02T10:00:00.000Z' },
    });
    // It is not counted as there anywhere, and it is still a staple.
    expect(listStock()).toEqual([]);
    expect(listGoneStaples()).toEqual([{ id: 'carrot', ref: CARROT, onList: true }]);
  });

  test('an open entry of the same thing is left as it is: nothing is added', async () => {
    const { shared } = await setUp();
    await localChange(
      shared,
      usedId(),
      LIST,
      () => '2026-12-02T09:00:00.000Z',
      () => ({
        put: [
          {
            key: 'typed',
            value: {
              name: 'Carrots',
              ingredientId: 'carrot',
              categoryId: 'veg',
              priority: 'now',
              amount: '1 kg',
              addedAt: '2026-12-02T09:00:00.000Z',
              origins: [{ kind: 'typed' }],
            },
          },
        ],
      }),
    );
    const before = (await shared.readCollection(usedId(), LIST)).records;
    expect((await markGone(CARROT, goneListing)).ok).toBe(true);
    expect((await shared.readCollection(usedId(), LIST)).records).toEqual(before);
    expect(listGoneStaples()).toHaveLength(1);
  });

  test('Undo takes both back: the staple is there as it was, the entry is off the list', async () => {
    const { shared } = await setUp();
    const gone = worked(await markGone(CARROT, goneListing));
    expect((await gone.undo()).ok).toBe(true);
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
    expect(await listOf(shared)).toEqual([]);
    expect(listGoneStaples()).toEqual([]);
    expect(listStock()).toHaveLength(1);
  });

  test('another space chosen before Undo: both go back in the space of the staple', async () => {
    const { shared } = await setUp();
    const home = usedId();
    const cabin = { id: 'c'.repeat(32), secret: 's', name: 'Cabin', storage: { type: 'device' } };
    await shared.putSpace(cabin as never);
    await state.stockSpace?.load();
    const gone = worked(await markGone(CARROT, goneListing));
    await state.stockSpace?.choose(cabin.id);
    expect(usedId()).toBe(cabin.id);
    expect((await gone.undo()).ok).toBe(true);
    expect(await liveStock(shared, cabin.id)).toEqual({});
    expect(await liveStock(shared, home)).toEqual({ carrot: { present: true, always: true } });
    const list = (await shared.readCollection(home, LIST)).records;
    expect(list.filter((r) => r.deleted !== true)).toEqual([]);
  });

  test('another space chosen while the entry is written: the staple goes out where the entry is', async () => {
    const mem = createMemoryStore();
    const cabin = { id: 'c'.repeat(32), secret: 's', name: 'Cabin', storage: { type: 'device' } };
    let choosing = false;
    const shared: Store = {
      ...mem,
      changeRecords: async (id, name, fn) => {
        const done = await mem.changeRecords(id, name, fn);
        if (choosing && name === LIST) await state.stockSpace?.choose(cabin.id);
        return done;
      },
    };
    await setUp({ shared });
    const home = usedId();
    await mem.putSpace(cabin as never);
    await state.stockSpace?.load();
    choosing = true;
    expect((await markGone(CARROT, goneListing)).ok).toBe(true);
    expect(usedId()).toBe(cabin.id);
    expect(await liveStock(mem, cabin.id)).toEqual({});
    expect(await liveStock(mem, home)).toMatchObject({ carrot: { present: false, always: true } });
  });

  test('Undo leaves an entry that was bought in the meantime', async () => {
    const { shared } = await setUp();
    const gone = worked(await markGone(CARROT, goneListing));
    const [made] = await listOf(shared);
    await buyInEmptio(shared, must(made).id, '2026-12-02T10:30:00.000Z');
    await gone.undo();
    expect((await listOf(shared)).map((e) => e.bought?.at)).toEqual(['2026-12-02T10:30:00.000Z']);
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
  });

  test('Undo says so when the entry cannot be taken off the list', async () => {
    const mem = createMemoryStore();
    let failing = false;
    const shared: Store = {
      ...mem,
      changeRecords: (id, name, fn) =>
        failing && name === LIST
          ? Promise.reject(new Error('closed database'))
          : mem.changeRecords(id, name, fn),
    };
    await setUp({ shared });
    const gone = worked(await markGone(CARROT, goneListing));
    failing = true;
    const undone = await gone.undo();
    expect(!undone.ok && undone.error.code).toBe('unavailable');
    expect(await listOf(mem)).toHaveLength(1);
  });

  test('every staple out: the staples are still set up (no offer to set them up)', async () => {
    await setUp();
    expect((await markGone(CARROT, goneListing)).ok).toBe(true);
    expect(listStock()).toEqual([]);
    expect(staplesSetUp()).toBe(true);
  });

  test('a thing that is no staple, or that is not there, is refused and writes nothing', async () => {
    const { shared } = await setUp();
    await untick(CARROT);
    const refused = await markGone(CARROT, goneListing);
    expect(!refused.ok && refused.error.code).toBe('not-found');
    await tick(CARROT);
    const plain = await markGone(CARROT, goneListing);
    expect(!plain.ok && plain.error.code).toBe('not-found');
    expect(await listOf(shared)).toEqual([]);
  });

  test('a second tap while it is out writes nothing more', async () => {
    const { shared } = await setUp();
    expect((await markGone(CARROT, goneListing)).ok).toBe(true);
    const before = await shared.readCollection(usedId(), 'stock');
    const again = await markGone(CARROT, goneListing);
    expect(!again.ok && again.error.code).toBe('not-found');
    expect(await shared.readCollection(usedId(), 'stock')).toEqual(before);
    expect(await listOf(shared)).toHaveLength(1);
  });
});

describe('back when bought', () => {
  test('a bought entry after it went out brings the staple back on the next read', async () => {
    const { shared, time } = await setUp();
    await markGone(CARROT, goneListing);
    const [made] = await listOf(shared);
    time.later(60);
    await buyInEmptio(shared, must(made).id, time.now());
    expect(listStock()).toEqual([]);
    await must(state.stockSpace).load();
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
    expect(listStock()).toEqual([{ id: 'carrot', ref: CARROT, always: true }]);
    expect(listGoneStaples()).toEqual([]);
  });

  test('no entry and an open entry: the staple stays out', async () => {
    const { shared } = await setUp();
    await markGone(CARROT, goneListing);
    await must(state.stockSpace).load();
    expect(listGoneStaples()).toHaveLength(1);
    expect(await liveStock(shared, usedId())).toMatchObject({ carrot: { present: false } });
  });

  test('an entry bought before the staple went out does not bring it back; a new one is made', async () => {
    const { shared, time } = await setUp();
    await localChange(
      shared,
      usedId(),
      LIST,
      () => '2026-12-02T08:00:00.000Z',
      () => ({
        put: [
          {
            key: 'old',
            value: {
              name: 'Carrot',
              ingredientId: 'carrot',
              categoryId: 'veg',
              priority: 'soon',
              addedAt: '2026-12-01T08:00:00.000Z',
              origins: [{ kind: 'typed' }],
              bought: { at: '2026-12-02T09:00:00.000Z' },
            },
          },
        ],
      }),
    );
    time.later(0);
    await markGone(CARROT, goneListing);
    await must(state.stockSpace).load();
    expect((await listOf(shared)).filter((e) => e.bought === undefined)).toHaveLength(1);
    expect(listGoneStaples()).toHaveLength(1);
    expect(await liveStock(shared, usedId())).toMatchObject({ carrot: { present: false } });
  });

  test('on start: a staple whose entry was bought while the app was closed is there at once', async () => {
    const { shared, time } = await setUp();
    await markGone(CARROT, goneListing);
    const [made] = await listOf(shared);
    time.later(3600);
    await buyInEmptio(shared, must(made).id, time.now());
    await startWithStock({ shared, now: time.now, examples: false });
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
  });

  test('an entry ticked and then unticked in Emptio before the next read changes nothing', async () => {
    const { shared, time } = await setUp();
    await markGone(CARROT, goneListing);
    const [made] = await listOf(shared);
    time.later(60);
    await buyInEmptio(shared, must(made).id, time.now());
    await localChange(
      shared,
      usedId(),
      LIST,
      () => '2026-12-09T00:00:01.000Z',
      (records) => {
        const value = { ...(records.find((r) => r.key === made?.id)?.value as object) } as {
          bought?: unknown;
        };
        delete value.bought;
        return { put: [{ key: must(made).id, value }] };
      },
    );
    await must(state.stockSpace).load();
    expect(listGoneStaples()).toHaveLength(1);
  });
});

describe('orderings', () => {
  test('the page closed after the list was written, before the stock: the staple stays there', async () => {
    const { shared, time } = await setUp();
    // The list write of "it's gone", alone (what is left when the page is gone before the stock write).
    const { handOverGone } = await import('../src/shared-list/hand-over');
    await handOverGone(
      must(state.stockSpace),
      { name: 'Carrot', ingredientId: 'carrot', origins: [{ kind: 'staple' }] },
      { now: time.now, newId: () => 'half' },
    );
    time.later(60);
    await buyInEmptio(shared, 'half', time.now());
    await must(state.stockSpace).load();
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
    expect(listGoneStaples()).toEqual([]);
  });

  test('the stock write fails: the entry is taken off the list again and the cook is told', async () => {
    const mem = createMemoryStore();
    let failing = false;
    const shared: Store = {
      ...mem,
      changeRecords: (id, name, fn) =>
        failing && name === 'stock'
          ? Promise.reject(new Error('closed database'))
          : mem.changeRecords(id, name, fn),
    };
    await setUp({ shared });
    failing = true;
    const done = await markGone(CARROT, goneListing);
    expect(!done.ok && done.error.code).toBe('unavailable');
    failing = false;
    expect(await listOf(mem)).toEqual([]);
    expect(await liveStock(mem, usedId())).toEqual({ carrot: { present: true, always: true } });
  });

  test('a read that cannot write the stock does not loop, and the next read brings the staple back', async () => {
    const mem = createMemoryStore();
    let failing = false;
    const shared: Store = {
      ...mem,
      changeRecords: (id, name, fn) =>
        failing && name === 'stock'
          ? Promise.reject(new Error('closed database'))
          : mem.changeRecords(id, name, fn),
    };
    const { time } = await setUp({ shared });
    await markGone(CARROT, goneListing);
    const [made] = await listOf(mem);
    time.later(60);
    await buyInEmptio(mem, must(made).id, time.now());
    failing = true;
    await must(state.stockSpace).load();
    expect(listGoneStaples()).toHaveLength(1);
    failing = false;
    await must(state.stockSpace).load();
    expect(listGoneStaples()).toEqual([]);
  });

  test('a purchase read while another staple is written back is brought back too', async () => {
    const mem = createMemoryStore();
    let gate: Promise<void> | undefined;
    let arrived = (): void => undefined;
    const atGate = new Promise<void>((resolve) => (arrived = resolve));
    const shared: Store = {
      ...mem,
      changeRecords: async (id, name, fn) => {
        if (name === 'stock' && gate !== undefined) {
          arrived();
          await gate;
        }
        return mem.changeRecords(id, name, fn);
      },
    };
    const { time } = await setUp({ shared });
    await tick(ONION, true);
    await markGone(CARROT, goneListing);
    await markGone(ONION, goneListing);
    const entryOf = async (id: string) =>
      must((await listOf(mem)).find((e) => e.ingredientId === id)).id;
    time.later(60);
    await buyInEmptio(mem, await entryOf('carrot'), time.now());
    let open = (): void => undefined;
    gate = new Promise<void>((resolve) => (open = resolve));
    // The carrot's write back waits; meanwhile a sync cycle reads the onion's purchase.
    const first = must(state.stockSpace).load();
    await atGate;
    await buyInEmptio(mem, await entryOf('onion'), time.now());
    await must(state.stockSpace).load();
    gate = undefined;
    open();
    await first;
    expect(await liveStock(mem, usedId())).toEqual({
      carrot: { present: true, always: true },
      onion: { present: true, always: true },
    });
  });

  test('the staple was unticked for good on another device meanwhile: a purchase does not bring it back', async () => {
    const { shared, time } = await setUp();
    await markGone(CARROT, goneListing);
    const [made] = await listOf(shared);
    // The other device's untick, as it would arrive by a cycle: not a staple any more.
    await localChange(
      shared,
      usedId(),
      'stock',
      () => '2026-12-02T10:00:30.000Z',
      () => ({
        put: [{ key: 'carrot', value: { present: false } }],
      }),
    );
    time.later(60);
    await buyInEmptio(shared, must(made).id, time.now());
    await must(state.stockSpace).load();
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: false } });
  });
});

describe('by hand', () => {
  test('"it\'s there again" makes the staple there; Undo makes it gone again, with its time', async () => {
    const { shared } = await setUp();
    await markGone(CARROT, goneListing);
    const back = worked(await bringStapleBack(CARROT));
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
    expect(listGoneStaples()).toEqual([]);
    await restoreStock(back.removed);
    expect(await liveStock(shared, usedId())).toEqual({
      carrot: { present: false, always: true, goneAt: '2026-12-02T10:00:00.000Z' },
    });
  });

  test('the entry stays on the list when the staple is brought back by hand', async () => {
    const { shared } = await setUp();
    await markGone(CARROT, goneListing);
    await bringStapleBack(CARROT);
    expect((await listOf(shared)).filter((e) => e.bought === undefined)).toHaveLength(1);
  });

  test('a staple that is there cannot be brought back again', async () => {
    await setUp();
    const done = await bringStapleBack(CARROT);
    expect(!done.ok && done.error.code).toBe('not-found');
  });

  test('ticking a staple that is out, as Stock → Add does, keeps it a staple', async () => {
    const { shared } = await setUp();
    await markGone(CARROT, goneListing);
    expect((await tick(CARROT)).ok).toBe(true);
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: true, always: true } });
    expect(listStock()).toEqual([{ id: 'carrot', ref: CARROT, always: true }]);
  });

  test('unticking an out staple for good drops it from the staples', async () => {
    const { shared } = await setUp();
    await markGone(CARROT, goneListing);
    expect((await untick(CARROT)).ok).toBe(true);
    expect(await liveStock(shared, usedId())).toEqual({ carrot: { present: false } });
    expect(listGoneStaples()).toEqual([]);
  });
});

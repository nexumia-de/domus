// After cooking (docs/behaviour.md#verdict-after-cooking, issue 43): the day for a shipped dish and
// a frame, the verdict (replace, clear, one record per dish), what a delete of an own dish takes
// and Undo brings back, the two readers other issues use (`cookedDishes`, `verdictOf`), and the
// export file: the round trip, a file of the previous version and "replace everything" with it.
// What it does not prove: fake-indexeddb, an injected clock, no browser; the screens are driven in
// e2e/dish-verdict.mjs.
import { describe, expect, test } from 'vitest';
import { buildExport, parseExport, serializeExport } from '@culina/engine';
import { dishListView } from '../src/browse/list-view';
import { cookedDaysByKey } from '../src/dishes/cooked-days';
import { liveRecords } from '../src/exchange/export-file';
import { applyMerge, applyReplace } from '../src/exchange/json-apply';
import { setupMerge } from '../src/exchange/merge-model';
import { recordValidators } from '../src/exchange/validators';
import { fullSets } from '../src/screens/import/summary';
import {
  clearCooked,
  clearVerdict,
  cookedDishes,
  cookedOn,
  giveVerdict,
  markCooked,
  removeFamily,
  restoreFamily,
  verdictOf,
} from '../src/notebook';
import { state } from '../src/notebook/state';
import { startWithStock } from './stock-helpers';
import { must } from './must';

const OWN = 'example-vegetable-plate';
const SHIPPED = 'bratkartoffeln';
const FRAME = 'burger-plate';
const AT = '2026-11-28T09:00:00.000Z';

const exportText = async (): Promise<string> => {
  const live = await liveRecords();
  if (!live.ok) throw new Error(live.error.code);
  return serializeExport(buildExport(live.records, AT));
};
const mineNow = async () =>
  fullSets(must(await liveRecords().then((r) => (r.ok ? r.records : undefined))));
const read = (text: string) => {
  const parsed = parseExport(text, recordValidators);
  if (!parsed.ok) throw new Error(parsed.error.code);
  return parsed.content;
};

describe('the day of a shipped dish and a frame', () => {
  test('is kept by id, apart from an own dish with the same id, and cleared', async () => {
    await startWithStock({ now: () => '2026-11-28T10:00:00.000Z' });
    expect(await markCooked('shipped', SHIPPED)).toEqual({ ok: true, date: '2026-11-28' });
    expect(await markCooked('shipped', FRAME)).toEqual({ ok: true, date: '2026-11-28' });
    expect(cookedOn('shipped', SHIPPED)).toBe('2026-11-28');
    expect(cookedOn('shipped', FRAME)).toBe('2026-11-28');
    expect(cookedOn('own', OWN)).toBeUndefined();
    expect([...cookedDishes().shipped.keys()].sort()).toEqual([SHIPPED, FRAME]);
    expect(await clearCooked('shipped', SHIPPED)).toEqual({ ok: true });
    expect(cookedOn('shipped', SHIPPED)).toBeUndefined();
    expect(cookedOn('shipped', FRAME)).toBe('2026-11-28');
  });

  test('"Not cooked for long" orders shipped dishes by it too', async () => {
    await startWithStock({ now: () => '2026-11-28T10:00:00.000Z' });
    const entry = (id: string, name: string) => ({
      key: `shipped:${id}`,
      origin: 'shipped' as const,
      id,
      name,
      href: `#/classic/${id}`,
      characters: [],
      complete: true,
    });
    const entries = [entry('a', 'Apple'), entry('b', 'Bean'), entry('c', 'Cabbage')];
    const days = cookedDaysByKey(
      [],
      new Map(),
      new Map([
        ['c', '2026-10-01'],
        ['b', '2026-11-01'],
      ]),
    );
    const view = dishListView(entries, {}, '', 'en', { cooked: days, notCookedFirst: true });
    expect(view.rows.map((r) => r.entry.name)).toEqual(['Cabbage', 'Bean', 'Apple']);
    expect(view.rows[0]?.meta.cooked).toBe('2026-10-01');
  });
});

describe('the verdict', () => {
  test('a new verdict replaces the old one, note included; one record per dish', async () => {
    await startWithStock();
    expect((await giveVerdict('shipped', SHIPPED, 'good', ' less salt ')).ok).toBe(true);
    expect(verdictOf('shipped', SHIPPED)).toEqual({ verdict: 'good', note: 'less salt' });
    expect((await giveVerdict('shipped', SHIPPED, 'okay')).ok).toBe(true);
    expect(verdictOf('shipped', SHIPPED)).toEqual({ verdict: 'okay' });
    expect(state.verdicts).toHaveLength(1);
    // Control: another dish has none.
    expect(verdictOf('shipped', FRAME)).toBeUndefined();
    expect(verdictOf('own', OWN)).toBeUndefined();
  });

  test('giving the same verdict again writes nothing', async () => {
    await startWithStock();
    await giveVerdict('shipped', SHIPPED, 'good', 'x');
    const rows = await must(state.store).listRows('verdicts');
    const before = rows.ok ? rows.rows[0]?.updatedAt : undefined;
    await giveVerdict('shipped', SHIPPED, 'good', 'x');
    const after = await must(state.store).listRows('verdicts');
    expect(after.ok && after.rows[0]?.updatedAt).toBe(before);
  });

  test('clearing removes it (a tombstone); an own dish by any version id', async () => {
    await startWithStock();
    await giveVerdict('own', OWN, 'not-for-me', 'too sweet');
    expect(verdictOf('own', OWN)).toEqual({ verdict: 'not-for-me', note: 'too sweet' });
    expect((await clearVerdict('own', OWN)).ok).toBe(true);
    expect(verdictOf('own', OWN)).toBeUndefined();
    const rows = await must(state.store).listRows('verdicts');
    expect(rows.ok && rows.rows.map((r) => r.deleted === true)).toEqual([true]);
  });

  test('an own dish that is not there gets none: not-found', async () => {
    await startWithStock();
    const done = await giveVerdict('own', 'u-nothing', 'good');
    expect(done.ok === false && done.error.code).toBe('not-found');
  });

  test('deleting an own dish takes its day and verdict, Undo brings them back; the shipped ones stay', async () => {
    await startWithStock();
    await markCooked('own', OWN);
    await giveVerdict('own', OWN, 'good', 'again');
    await giveVerdict('shipped', OWN, 'okay');
    const removed = must(await removeFamily('dishes', OWN).then((r) => (r.ok ? r : undefined)));
    expect(verdictOf('own', OWN)).toBeUndefined();
    expect(verdictOf('shipped', OWN)).toEqual({ verdict: 'okay' });
    expect((await restoreFamily(removed.removed)).ok).toBe(true);
    expect(verdictOf('own', OWN)).toEqual({ verdict: 'good', note: 'again' });
    expect(cookedOn('own', OWN)).toBeDefined();
  });
});

describe('the export file of format 6', () => {
  test('round trip: days of both origins and the verdicts come back through "Merge now"', async () => {
    await startWithStock({ now: () => '2026-11-28T10:00:00.000Z' });
    await markCooked('own', OWN);
    await markCooked('shipped', SHIPPED);
    await giveVerdict('shipped', SHIPPED, 'good', 'less salt');
    await giveVerdict('own', OWN, 'okay');
    const text = await exportText();
    expect(JSON.parse(text)).toMatchObject({ formatVersion: 6 });
    await startWithStock({ examples: false });
    expect(verdictOf('shipped', SHIPPED)).toBeUndefined();
    const content = read(text);
    const mine = await mineNow();
    const { plan } = setupMerge(content.records, mine, new Map());
    must(await applyMerge(plan, new Map(), mine).then((r) => (r.ok ? r : undefined)));
    expect(cookedOn('shipped', SHIPPED)).toBe('2026-11-28');
    expect(verdictOf('shipped', SHIPPED)).toEqual({ verdict: 'good', note: 'less salt' });
    // The own dish's records are taken only when its dish comes with the file: it does here.
    expect(verdictOf('own', OWN)).toEqual({ verdict: 'okay' });
  });

  test('a file of format 5 (days without origin) imports; replacing with it leaves the verdicts and the days of shipped dishes', async () => {
    await startWithStock({ now: () => '2026-11-28T10:00:00.000Z' });
    await markCooked('shipped', SHIPPED);
    await giveVerdict('shipped', SHIPPED, 'good');
    const live = await liveRecords();
    if (!live.ok) throw new Error(live.error.code);
    const old = JSON.stringify({
      format: 'culina-export',
      formatVersion: 5,
      dishes: live.records.dishes,
      components: live.records.components,
      ingredients: live.records.ingredients,
      cooked: [{ id: `cooked-${OWN}`, dish: OWN, date: '2026-11-02' }],
    });
    const content = read(old);
    expect(content.fileVersion).toBe(5);
    expect(content.records.cooked).toEqual([
      { id: `cooked-own-${OWN}`, origin: 'own', dish: OWN, date: '2026-11-02' },
    ]);
    expect(content.records.verdicts).toEqual([]);
    const done = await applyReplace(content.records, await mineNow(), 5);
    expect(done.ok).toBe(true);
    expect(cookedOn('own', OWN)).toBe('2026-11-02');
    expect(cookedOn('shipped', SHIPPED)).toBe('2026-11-28');
    expect(verdictOf('shipped', SHIPPED)).toEqual({ verdict: 'good' });
  });

  test('"replace everything" with a format 6 file makes days and verdicts the file\'s', async () => {
    const clock = { now: '2026-11-02T10:00:00.000Z' };
    await startWithStock({ now: () => clock.now });
    await giveVerdict('shipped', SHIPPED, 'good');
    const text = await exportText();
    clock.now = '2026-11-28T10:00:00.000Z';
    await giveVerdict('shipped', SHIPPED, 'not-for-me');
    await giveVerdict('shipped', FRAME, 'okay');
    await markCooked('shipped', FRAME);
    const content = read(text);
    const done = await applyReplace(content.records, await mineNow(), content.fileVersion);
    expect(done.ok).toBe(true);
    expect(verdictOf('shipped', SHIPPED)).toEqual({ verdict: 'good' });
    expect(verdictOf('shipped', FRAME)).toBeUndefined();
    expect(cookedOn('shipped', FRAME)).toBeUndefined();
  });

  test('a verdict of an own dish that is neither here nor in the file is not exported', async () => {
    await startWithStock();
    await giveVerdict('own', OWN, 'good');
    // Another tab deleted the dish meanwhile: its first version is gone from the store.
    expect((await must(state.store).remove('dishes', OWN)).ok).toBe(true);
    const live = await liveRecords();
    expect(live.ok && live.records.verdicts).toEqual([]);
  });
});

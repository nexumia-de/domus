// "Save staples" as one edit (src/shared-stock/staples-edit.ts), from the records as stored: what each
// kind of record becomes, that a record nobody named stays, and that Undo puts back what was there.
// Pure; not proved here: the write (staples-save.test.ts, the native app's staples.test.ts).
import { expect, test } from 'vitest';
import type { SyncRecord } from '../src/shared-stock/edits';
import { restoreStaplesEdit, staplesEdit } from '../src/shared-stock/staples-edit';

const rec = (key: string, value: unknown): SyncRecord => ({ key, updatedAt: 'x', value });
const OUT = { present: false, always: true, goneAt: '2026-12-02T10:00:00.000Z' };
type Edited = ReturnType<typeof staplesEdit>;
const written = (done: { edit: Edited['edit'] }): Record<string, unknown> =>
  Object.fromEntries((done.edit.put ?? []).map(({ key, value }) => [key, value]));

test('what is chosen becomes a staple and keeps what was entered; one that is a staple is not written', () => {
  const records = [
    rec('milk', { present: true, bestBefore: '2026-12-24', mixtura: 'x' }),
    rec('leek', { present: false, mixtura: 'y' }),
    rec('salt', { present: true, always: true }),
    rec('rice', OUT),
    rec('soup', { present: true, note: 'a', batches: [{ note: 'b', mixtura: 'z' }] }),
  ];
  const done = staplesEdit(records, ['milk', 'leek', 'salt', 'rice', 'soup', 'egg'], []);
  expect(written(done)).toEqual({
    milk: { present: true, always: true, bestBefore: '2026-12-24', mixtura: 'x' },
    leek: { present: true, always: true, mixtura: 'y' },
    soup: { present: true, always: true, note: 'a', batches: [{ note: 'b', mixtura: 'z' }] },
    egg: { present: true, always: true },
  });
});

test('what is dropped is no staple: a bare one goes, one with an amount stays, one that is out ends', () => {
  const records = [
    rec('salt', { present: true, always: true, mixtura: 'x' }),
    rec('milk', { present: true, always: true, amount: { value: 1, unit: 'l' } }),
    rec('rice', OUT),
    rec('leek', { present: true }),
  ];
  const done = staplesEdit(records, [], ['salt', 'milk', 'rice', 'leek', 'never']);
  expect(written(done)).toEqual({
    salt: { present: false, mixtura: 'x' },
    milk: { present: true, amount: { value: 1, unit: 'l' } },
    rice: { present: false },
  });
});

test('a staple neither chosen nor dropped stays: another device set it up meanwhile', () => {
  const done = staplesEdit([rec('salt', { present: true, always: true })], ['egg'], ['leek']);
  expect(Object.keys(written(done))).toEqual(['egg']);
});

test('nothing to change is no write', () => {
  expect(staplesEdit([rec('salt', OUT)], ['salt'], ['egg'])).toEqual({ edit: {}, outcome: [] });
});

test('Undo puts every record back, with what another app wrote since', () => {
  const before = [rec('salt', { present: true, always: true }), rec('rice', OUT)];
  const done = staplesEdit(before, ['egg'], ['salt', 'rice']);
  if (!('outcome' in done)) throw new Error('refused');
  const after = Object.entries(written(done)).map(([key, value]) =>
    rec(key, { ...(value as object), mixtura: 'new' }),
  );
  expect(written(restoreStaplesEdit(after, done.outcome))).toEqual({
    salt: { present: true, always: true, mixtura: 'new' },
    rice: { ...OUT, mixtura: 'new' },
    egg: { present: false, mixtura: 'new' },
  });
});

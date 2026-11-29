// Migration 1 to 2 of the local store (docs/data-model.md#storage-and-migrations): a day a dish was
// cooked gets an origin and its id carries it. The fake-indexeddb here is not a real browser's.
import { describe, expect, test } from 'vitest';
import { MIGRATIONS, schemaVersionOf } from '../src/store/migrations';
import { openStore, type Rows } from '../src/store';
import { dumpRaw, freshFactory, seedRaw } from './store-helpers';

const NOW = () => '2026-11-28T08:00:00.000Z';
const FAMILY = 'u-3f1c2a52-8d1e-4b7a-9c01-5a1e0c0ffee4';
const GONE = 'u-3f1c2a52-8d1e-4b7a-9c01-5a1e0c0ffee5';
const T = '2026-11-24T08:00:00.000Z';

const before = (): Partial<Rows> => ({
  cooked: [
    {
      key: `cooked-${FAMILY}`,
      updatedAt: T,
      value: { id: `cooked-${FAMILY}`, dish: FAMILY, date: '2026-11-20' },
    },
    { key: `cooked-${GONE}`, updatedAt: T, deleted: true },
  ],
  favourites: [
    {
      key: 'favourite-shipped-bratkartoffeln',
      updatedAt: T,
      value: {
        id: 'favourite-shipped-bratkartoffeln',
        origin: 'shipped',
        dish: 'bratkartoffeln',
      },
    },
  ],
});

describe('the shipped migration 1 to 2', () => {
  test('the schema is version 2: one migration', () => {
    expect(MIGRATIONS).toHaveLength(1);
    expect(schemaVersionOf(MIGRATIONS)).toBe(2);
  });

  test('a day of an own dish and a tombstone move to the id with the origin; other kinds stay', async () => {
    const factory = freshFactory();
    await seedRaw(factory, 1, before());
    const result = await openStore({ now: NOW, indexedDB: factory });
    expect(result.ok).toBe(true);
    const raw = await dumpRaw(factory);
    expect(raw.cooked).toEqual([
      {
        key: `cooked-own-${FAMILY}`,
        updatedAt: T,
        value: {
          id: `cooked-own-${FAMILY}`,
          origin: 'own',
          dish: FAMILY,
          date: '2026-11-20',
        },
      },
      { key: `cooked-own-${GONE}`, updatedAt: T, deleted: true },
    ]);
    expect(raw.favourites).toEqual(before().favourites);
    expect(raw.meta).toEqual([{ key: 'schemaVersion', value: 2 }]);
    expect(raw.backup).toEqual([]);
  });

  test('a database already at version 2 is not migrated again', async () => {
    const factory = freshFactory();
    await seedRaw(factory, 1, before());
    await openStore({ now: NOW, indexedDB: factory });
    const first = await dumpRaw(factory);
    const again = await openStore({ now: NOW, indexedDB: factory });
    expect(again.ok).toBe(true);
    expect((await dumpRaw(factory)).cooked).toEqual(first.cooked);
  });

  test('a store that fails half way (a row that breaks its schema after the move) keeps the old rows and says migration-failed', async () => {
    const factory = freshFactory();
    const rows = before();
    rows.cooked = [
      ...(rows.cooked ?? []),
      {
        key: `cooked-${GONE}x`,
        updatedAt: T,
        value: { id: `cooked-${GONE}x`, dish: GONE, date: 'yesterday' },
      },
    ];
    await seedRaw(factory, 1, rows);
    const result = await openStore({ now: NOW, indexedDB: factory });
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'migration-failed', step: '1->2' },
    });
    const raw = await dumpRaw(factory);
    expect(raw.cooked).toEqual(rows.cooked);
    expect(raw.meta).toEqual([{ key: 'schemaVersion', value: 1 }]);
    expect(raw.backup).toEqual([]);
    if (result.ok || !result.readOnly) throw new Error('no read-only handle');
    const old = await result.readOnly.list('cooked');
    expect(old.ok && old.records).toHaveLength(2);
  });
});

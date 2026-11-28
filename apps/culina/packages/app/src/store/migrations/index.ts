import { cookedRecordOfVersion6 } from '@culina/engine';
import type { Migration, Row } from '../types';

/**
 * 1 -> 2 (2026-11-28, issue 43): a day a dish was cooked has an origin, and its id carries it.
 * Until then only own dishes had a day, with the id `cooked-<family>`; such a row becomes
 * `cooked-own-<family>` with `origin: own`, tombstones included (a tombstone has no value, so only
 * its key changes). A row that already has the new shape is left alone.
 */
const cookedWithOrigin: Migration = {
  from: 1,
  to: 2,
  migrate: (rows) => {
    const move = (row: Row): Row => {
      if (row.key.startsWith('cooked-own-') || row.key.startsWith('cooked-shipped-')) return row;
      if (row.value === undefined) {
        return { ...row, key: `cooked-own-${row.key.replace(/^cooked-/, '')}` };
      }
      const value = cookedRecordOfVersion6(row.value) as Row['value'];
      return { ...row, key: value?.id ?? row.key, ...(value === undefined ? {} : { value }) };
    };
    return { ...rows, cooked: rows.cooked.map(move) };
  },
};

/**
 * The real migrations, in order: `{ from: n, to: n + 1, migrate }`, pure functions over plain
 * rows. The schema version is 1 + the number of migrations. Each migration gets a before and after
 * fixture in `test/fixtures/store/`.
 */
export const MIGRATIONS: readonly Migration[] = [cookedWithOrigin];

export const schemaVersionOf = (migrations: readonly Migration[]): number => 1 + migrations.length;

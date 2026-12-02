// The staples that are out, and what the shopping list says of them (issue 40, docs/behaviour.md#stock).
// Pure: the records of the collections `stock` and `list` of the used space come in. A staple is
// out when its record is `present: false` with `always: true` kept; it is on the list when an
// open entry names its ingredient, and it is back when an entry of that ingredient was bought
// after it went out. Entries are matched by the ingredient id Culina's hand-over writes.
import { entriesOf, type Entry } from '@nexumia-de/list';
import type { SyncRecord } from '../shared-stock/edits';
import { outStapleOf } from '../shared-stock/value';

/** A staple that is out. */
export interface OutStaple {
  /** The record's key: the ingredient's id. */
  key: string;
  /** When it went out; absent when the record has no valid time (only a hand-back ends that). */
  goneAt?: string;
  /** Whether the list holds an open entry for it. */
  onList: boolean;
}

/** A staple to bring back: its key and when the entry that brings it was bought. */
export interface Returning {
  key: string;
  boughtAt: string;
}

const isBought = (entry: Entry): entry is Entry & { bought: { at: string } } =>
  entry.bought !== undefined;

/** The staples that are out, with whether each is on the list; the order of the records. */
export const outStaples = (
  stock: readonly SyncRecord[],
  list: readonly SyncRecord[],
): OutStaple[] => {
  const open = new Set(
    entriesOf(list).flatMap((e) =>
      e.bought === undefined && e.ingredientId ? [e.ingredientId] : [],
    ),
  );
  return stock.flatMap((record) => {
    if (record.deleted === true) return [];
    const out = outStapleOf(record.value);
    if (out === undefined) return [];
    return [{ key: record.key, ...out, onList: open.has(record.key) }];
  });
};

/**
 * The staples whose bought entry is later than the time they went out: each with the latest
 * such purchase. A purchase at the very moment they went out, or before, does not count; nor
 * does one of a staple whose time is unknown.
 */
export const returning = (
  stock: readonly SyncRecord[],
  list: readonly SyncRecord[],
): Returning[] => {
  const bought = entriesOf(list).filter(isBought);
  return outStaples(stock, list).flatMap(({ key, goneAt }) => {
    if (goneAt === undefined) return [];
    const times = bought
      .filter((e) => e.ingredientId === key && Date.parse(e.bought.at) > Date.parse(goneAt))
      .map((e) => e.bought.at)
      .sort((a, b) => Date.parse(b) - Date.parse(a));
    const [boughtAt] = times;
    return boughtAt === undefined ? [] : [{ key, boughtAt }];
  });
};

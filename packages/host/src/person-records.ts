// The records an app keeps per person, and what happens to them when a person is removed, merged
// into another or a device joins another space. Such a collection keys its records
// `<person id>/<rest>` (Mixtura's `ratings` and `tasting`); person ids are base64url, so the first `/` ends them.
// See docs/persons.md.
import type { SyncRecord } from '@nexumia-de/materia';
import { localChange } from './cycle';
import type { Store } from './store';

/**
 * The collections whose keys start with a person id. An app that keeps something personal adds its
 * collection here, so removing, merging and moving persons carry it along.
 */
export const PERSONAL_COLLECTIONS: readonly string[] = ['ratings', 'tasting'];

/** A person in a space. */
export interface PersonRef {
  spaceId: string;
  personId: string;
}

export interface MoveResult {
  /** Records now under the target person. */
  moved: number;
  /** Records dropped because the target person already had one under that key. */
  kept: number;
}

const prefixOf = (personId: string): string => `${personId}/`;

const liveOf = (records: readonly SyncRecord[], personId: string): SyncRecord[] =>
  records.filter((r) => r.deleted !== true && r.key.startsWith(prefixOf(personId)));

/** How many live personal records the person has in the space, over all personal collections. */
export async function countPersonalRecords(store: Store, ref: PersonRef): Promise<number> {
  let count = 0;
  for (const collection of PERSONAL_COLLECTIONS) {
    count += liveOf(
      (await store.readCollection(ref.spaceId, collection)).records,
      ref.personId,
    ).length;
  }
  return count;
}

/** Tombstones the person's personal records in the space. */
export async function removePersonalRecords(
  store: Store,
  ref: PersonRef,
  now: () => string,
): Promise<number> {
  let removed = 0;
  let count = 0;
  for (const collection of PERSONAL_COLLECTIONS) {
    await localChange(store, ref.spaceId, collection, now, (records) => {
      const keys = liveOf(records, ref.personId).map((r) => r.key);
      count = keys.length;
      return { remove: keys };
    });
    removed += count;
  }
  return removed;
}

/**
 * Moves the personal records of one person to another, in the same space or across spaces. Where
 * the target person already has a record under the same key, that one is kept and the source's is
 * dropped. The copy is written before the source is removed, so a failure in between leaves
 * records in both places and a second run finishes the job; nothing is lost. When the target space
 * is gone after the copy (left in another tab), the move stops and the source is not touched.
 */
export async function movePersonalRecords(
  store: Store,
  from: PersonRef,
  to: PersonRef,
  now: () => string,
): Promise<MoveResult> {
  const result: MoveResult = { moved: 0, kept: 0 };
  if (from.spaceId === to.spaceId && from.personId === to.personId) return result;
  for (const collection of PERSONAL_COLLECTIONS) {
    const source = liveOf(
      (await store.readCollection(from.spaceId, collection)).records,
      from.personId,
    );
    if (source.length === 0) continue;
    let moved = 0;
    let kept = 0;
    await localChange(store, to.spaceId, collection, now, (records) => {
      moved = 0;
      kept = 0;
      const taken = new Set(liveOf(records, to.personId).map((r) => r.key));
      const put = [];
      for (const { key, value } of source) {
        const target = prefixOf(to.personId) + key.slice(prefixOf(from.personId).length);
        if (taken.has(target)) kept++;
        else {
          put.push({ key: target, value });
          moved++;
        }
      }
      return { put };
    });
    // The target space was left meanwhile (in another tab): the store dropped the copy, so the
    // source keeps its records.
    if (!(await store.getSpace(to.spaceId))) break;
    result.moved += moved;
    result.kept += kept;
    // Only what was copied: a record the person changed since is left for the next run.
    const copied = new Map(source.map((r) => [r.key, r.updatedAt]));
    await localChange(store, from.spaceId, collection, now, (records) => ({
      remove: records.filter((r) => copied.get(r.key) === r.updatedAt).map((r) => r.key),
    }));
  }
  return result;
}

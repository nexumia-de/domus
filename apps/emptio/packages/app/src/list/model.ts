// The list as the screens see it, read from the records of a space's
// collections (docs/data-model.md). The collections are shared and may come
// from another device, so nothing is trusted: a record whose value is no entry
// is not shown and is left untouched. The entry and its record (`LIST`,
// `entriesOf`, `isEntryValue`) are the shared list package's (packages/list).
import type { CategoryChange } from '@emptio/engine';
import { CATEGORIES, LIST, type StoredRecord } from '@nexumia-de/list';

// The name of the collection of the categories is the list package's too: Culina reads the
// household's words from it (packages/list/docs/rules.md#words-of-the-household).
export { CATEGORIES };
/** The collection of the KitchenOwl connection and its links (docs/kitchenowl.md). */
export const KITCHENOWL = 'kitchenowl';
export const COLLECTIONS: readonly string[] = [LIST, CATEGORIES, KITCHENOWL];

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isOptionalText = (value: unknown): boolean =>
  value === undefined || typeof value === 'string';

/**
 * Whether a stored value is a category record: an optional name, an optional `hidden: true`. Its
 * `words` are read by the list package (`categoryWordsOf`), which leaves out what is no word.
 */
export function isCategoryValue(value: unknown): value is { name?: string; hidden?: true } {
  return (
    isObject(value) &&
    isOptionalText(value['name']) &&
    (value['hidden'] === undefined || value['hidden'] === true)
  );
}

/** What the household changed about categories, among the records. */
export function categoryChangesOf(records: readonly StoredRecord[]): CategoryChange[] {
  const changes: CategoryChange[] = [];
  for (const record of records) {
    if (record.deleted === true || !isCategoryValue(record.value)) continue;
    const name = record.value.name?.trim();
    changes.push({
      id: record.key,
      ...(name === undefined || name === '' ? {} : { name }),
      ...(record.value.hidden === true ? { hidden: true } : {}),
    });
  }
  return changes;
}

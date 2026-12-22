// The household's own words for a category (docs/rules.md#words-of-the-household): the field `words`
// of a record of the collection `list-categories`. Emptio writes that collection; every app that
// puts something on the list reads the words from it. The collection is shared, so nothing is
// trusted: what is no word is left out and left untouched.
import type { StoredRecord } from './record';
import { compareText } from './sort-key';
import { wordKey } from './usual-items';

/** The collection of what the household changed about categories. */
export const CATEGORIES = 'list-categories';

/** The words that send a new entry to a category. */
export interface CategoryWords {
  categoryId: string;
  words: readonly string[];
}

/** The words stored in the value of a category's record. */
export function wordsIn(value: unknown): string[] {
  if (value === null || typeof value !== 'object') return [];
  const words = (value as Record<string, unknown>)['words'];
  if (!Array.isArray(words)) return [];
  return words.filter((word): word is string => typeof word === 'string' && wordKey(word) !== '');
}

/**
 * The household's words by category, in the order of the records. A word stands under one category:
 * where two devices gave it to two, the record written later has it (then the larger key).
 */
export function categoryWordsOf(records: readonly StoredRecord[]): CategoryWords[] {
  const live = records.filter((record) => record.deleted !== true);
  const holder = new Map<string, string>();
  for (const record of [...live].sort(
    (a, b) => compareText(a.updatedAt, b.updatedAt) || compareText(a.key, b.key),
  )) {
    for (const word of wordsIn(record.value)) holder.set(wordKey(word), record.key);
  }
  const out: CategoryWords[] = [];
  for (const record of live) {
    const seen = new Set<string>();
    const words = wordsIn(record.value).filter((word) => {
      const key = wordKey(word);
      if (holder.get(key) !== record.key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (words.length > 0) out.push({ categoryId: record.key, words });
  }
  return out;
}

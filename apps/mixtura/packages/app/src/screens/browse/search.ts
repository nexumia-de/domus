// Searching by name, one order for every list: the drinks, the stock, the ingredient sheets and
// the native app (core.ts). Pure (docs/screens-browse.md#search-order).

import { normalise } from './normalise';

/**
 * Text as the search compares it: case, accents, apostrophes and punctuation (hyphens too) do not
 * matter, "&" is "and".
 */
export function searchText(text: string): string {
  return normalise(
    text
      .replace(/['’‘ʼ]/g, '')
      .replace(/&/g, ' and ')
      .replace(/№/g, ' no ')
      .normalize('NFD')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' '),
  );
}

/** The words of a query; none when it has no letter and no digit, which is no search. */
export const searchWords = (q: string): string[] => searchText(q).split(' ').filter(Boolean);

export interface Searched {
  name: string;
  /** A second name that counts like the first: the English one of an ingredient shown in German. */
  nameEn?: string | undefined;
  /** What else finds the item, after every hit by name: ingredients and tags, or its groups. */
  other?: string;
}

/** Whether every word is in this one name; true without a word. */
export function inName(words: readonly string[], name: string): boolean {
  const text = searchText(name);
  return words.every((w) => text.includes(w));
}

/**
 * How well an item matches, 0 is best: the exact name, a name that starts with the query, every
 * word of the query starting a word of the name, every word somewhere in the name, every word in
 * the name or the other text. Undefined: no match.
 */
function rankOf(words: readonly string[], item: Searched): number | undefined {
  const names = [item.name, item.nameEn ?? ''].map(searchText).filter(Boolean);
  const best = Math.min(...names.map((name) => rankOfName(words, name)));
  if (best < NOT_BY_NAME) return best;
  const all = [...names, searchText(item.other ?? '')].join(' ');
  return words.every((w) => all.includes(w)) ? NOT_BY_NAME : undefined;
}

const NOT_BY_NAME = 4;

function rankOfName(words: readonly string[], name: string): number {
  const query = words.join(' ');
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  if (words.every((w) => ` ${name}`.includes(` ${w}`))) return 2;
  return words.every((w) => name.includes(w)) ? 3 : NOT_BY_NAME;
}

const byName = new Intl.Collator('en', { sensitivity: 'base' });

/** The items that match, best first, within a rank by name; all of them as they are without a word. */
export function searchBy<T>(
  items: readonly T[],
  q: string,
  textOf: (item: T) => Searched,
): readonly T[] {
  const words = searchWords(q);
  if (words.length === 0) return items;
  return items
    .flatMap((item) => {
      const text = textOf(item);
      const rank = rankOf(words, text);
      return rank === undefined ? [] : [{ item, name: text.name, rank }];
    })
    .sort((a, b) => a.rank - b.rank || byName.compare(a.name, b.name))
    .map((hit) => hit.item);
}

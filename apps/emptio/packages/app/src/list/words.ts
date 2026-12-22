// The words that give a new entry its category, as the page of the words shows and changes them:
// the household's own (stored in the records of the categories, docs/data-model.md#category) and
// the built-in ones (data of the list package). What is recognised is the list package's rule 4.
import { STARTING_CATEGORIES } from '@emptio/engine';
import { localChange } from '@nexumia-de/hospes';
import {
  OTHER_CATEGORY,
  USUAL_ITEMS,
  categoryWordsOf,
  compareText,
  newEntryCategory,
  sortKey,
  wordKey,
  wordsIn,
  type CategoryWords,
  type Entry,
} from '@nexumia-de/list';
import type { ListDeps } from './actions';
import type { Category } from './categories';
import { CATEGORIES, isCategoryValue } from './model';

const startingIds: ReadonlySet<string> = new Set(STARTING_CATEGORIES.map((c) => c.id));

/** A word of the household and the category it stands for. */
export interface OwnWord {
  word: string;
  category: Category;
}

/**
 * The household's words in the order of the categories, under each by name. A word in a record
 * that is no category shown here (another app's or version's) sends an entry to `other`, so it is
 * listed there, where it can be taken away.
 */
export function ownWords(
  words: readonly CategoryWords[],
  categories: readonly Category[],
): OwnWord[] {
  const known = new Set(categories.map((c) => c.id));
  const under = (c: CategoryWords): string =>
    known.has(c.categoryId) ? c.categoryId : OTHER_CATEGORY;
  return categories.flatMap((category) =>
    words
      .filter((c) => under(c) === category.id)
      .flatMap((c) => [...c.words])
      .sort((a, b) => compareText(sortKey(a), sortKey(b)))
      .map((word) => ({ word, category })),
  );
}

/**
 * The built-in words of each category in one language, without the ones the household gave a
 * category itself; a category without any is left out.
 */
export function builtInWords(
  words: readonly CategoryWords[],
  categories: readonly Category[],
  lang: 'en' | 'de',
): { category: Category; words: string[] }[] {
  const own = new Set(words.flatMap((c) => c.words.map(wordKey)));
  return categories.flatMap((category) => {
    const names = (USUAL_ITEMS[category.id]?.[lang] ?? []).filter((n) => !own.has(wordKey(n)));
    return names.length === 0 ? [] : [{ category, words: names }];
  });
}

/**
 * The category a new entry of this name gets now (rule 4), as the list shows it: a hidden or
 * removed one reads as the last. Undefined for a name without a letter or digit.
 */
export function categoryNow(
  name: string,
  state: { entries: readonly Entry[]; words: readonly CategoryWords[] },
  categories: readonly Category[],
): Category | undefined {
  if (wordKey(name) === '') return undefined;
  const id = newEntryCategory({ name, earlier: state.entries, words: state.words });
  return (
    categories.find((c) => c.id === id && !c.hidden) ??
    categories.find((c) => c.id === OTHER_CATEGORY)
  );
}

/** A value without a word, and without `words` once none is left. */
function without(value: Record<string, unknown>, key: string): Record<string, unknown> {
  const left = wordsIn(value).filter((word) => wordKey(word) !== key);
  const { words: _words, ...rest } = value;
  void _words;
  return left.length === 0 ? rest : { ...rest, words: left };
}

/**
 * Gives a word to a category, in one atomic change: it leaves any other category that had it.
 * With `ifFree`, only while no category has it.
 * @returns The word as stored; null when it has no letter or digit, or the category is gone.
 */
export async function setWord(
  deps: ListDeps,
  spaceId: string,
  categoryId: string,
  word: string,
  options: { ifFree?: boolean } = {},
): Promise<string | null> {
  const stored = word.trim().replace(/\s+/g, ' ');
  const key = wordKey(stored);
  if (key === '') return null;
  let done = false;
  await localChange(deps.store, spaceId, CATEGORIES, deps.now, (records) => {
    const valueOf = (id: string): Record<string, unknown> | undefined => {
      const record = records.find((r) => r.key === id && r.deleted !== true);
      return record !== undefined && isCategoryValue(record.value)
        ? { ...(record.value as Record<string, unknown>) }
        : undefined;
    };
    const target = valueOf(categoryId);
    // An own category removed meanwhile (another tab, another device) is not made again.
    if (target === undefined && !startingIds.has(categoryId)) return {};
    // Undo of a removal: a word given to a category since (another device) keeps that one.
    if (
      options.ifFree === true &&
      categoryWordsOf(records).some((c) => c.words.some((w) => wordKey(w) === key))
    ) {
      return {};
    }
    done = true;
    const others = withoutWord(records, key, categoryId);
    const rest = without(target ?? {}, key);
    return {
      put: [
        ...others.put,
        { key: categoryId, value: { ...rest, words: [...wordsIn(rest), stored] } },
      ],
      remove: others.remove,
    };
  });
  return done ? stored : null;
}

/** Takes a word of the household away; the built-in words decide again. */
export async function removeWord(deps: ListDeps, spaceId: string, word: string): Promise<void> {
  await localChange(deps.store, spaceId, CATEGORIES, deps.now, (records) =>
    withoutWord(records, wordKey(word)),
  );
}

/** The records that hold a word, written without it; one left with nothing is removed. */
function withoutWord(
  records: readonly { key: string; deleted?: true; value?: unknown }[],
  key: string,
  except?: string,
): { put: { key: string; value: unknown }[]; remove: string[] } {
  const put: { key: string; value: unknown }[] = [];
  const remove: string[] = [];
  for (const record of records) {
    if (record.deleted === true || record.key === except) continue;
    if (!wordsIn(record.value).some((word) => wordKey(word) === key)) continue;
    const value = without(record.value as Record<string, unknown>, key);
    // A starting category that is as shipped again needs no record.
    if (Object.keys(value).length === 0) remove.push(record.key);
    else put.push({ key: record.key, value });
  }
  return { put, remove };
}

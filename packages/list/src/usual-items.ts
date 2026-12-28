// Rule 4, step 3 (docs/rules.md#4-category-of-a-new-entry): the category a name gets
// from the usual things a household buys, and from the household's own words. The list is data of this package (docs/rules.md#usual-items)
// and names its source and licence. Its category ids are Emptio's starting categories.
import data from '../data/usual-items.json';
import type { CategoryWords } from './category-words';
import { sortKey } from './sort-key';

export const USUAL_ITEMS_SOURCE: string = data.source;

/** The names of the list by category, as written in the data. */
export const USUAL_ITEMS: Readonly<
  Record<string, { de: readonly string[]; en: readonly string[] }>
> = data.items;

/** What a plural or a case adds to a word: "Tomate" is found in "Tomaten", "egg" in "eggs". */
const ENDINGS = new Set(['', 'e', 'n', 's', 'en', 'es', 'er', 'nen']);
/** A shorter head would be found in words it has nothing to do with ("Tee" in "Kaffee"). */
const MIN_HEAD = 4;
/**
 * Ends of German words that end like an item and are none: "Glutenfreier" and "Geburtstagsfeier"
 * hold no "Eier". Only an item at least as long is found there.
 */
const NO_HEADS = ['freier', 'feier'];
/** Eggs all the same, by where they are from: "Hofeier" (a party in the yard is a "Hoffeier"). */
const EGGS = ['hofeier', 'dorfeier'];

/** Whether a word only looks as if it ended with the head. */
const looksLike = (word: string, head: string): boolean =>
  NO_HEADS.some((end) => end.length > head.length && word.endsWith(end)) &&
  !EGGS.some((end) => word.endsWith(end));

const words = (key: string): string[] => key.split(/[^\p{L}\p{N}]+/u).filter((w) => w !== '');

/** Key of a name as the rule compares it: the sort key, its words joined by one space; '' for none. */
export const wordKey = (name: string): string => words(sortKey(name)).join(' ');

/** Names that stand for a category, ready to be looked for in a name. */
interface Table {
  byKey: ReadonlyMap<string, string>;
  /** The one-word names, the longest first, so that "Schwein" is found before "Wein". */
  heads: readonly string[];
}

function tableOf(names: Iterable<readonly [name: string, categoryId: string]>): Table {
  const byKey = new Map<string, string>();
  for (const [name, categoryId] of names) {
    const key = wordKey(name);
    if (key !== '' && !byKey.has(key)) byKey.set(key, categoryId);
  }
  const heads = [...byKey.keys()]
    .filter((key) => !key.includes(' ') && key.length >= MIN_HEAD)
    .sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return { byKey, heads };
}

const USUAL = tableOf(
  Object.entries(USUAL_ITEMS).flatMap(([categoryId, names]) =>
    [...names.de, ...names.en].map((name) => [name, categoryId] as const),
  ),
);

/** What a name is recognised as, and whether a word of the household's own decided it. */
export interface Recognised {
  categoryId: string;
  own: boolean;
}

/** How one word of a name holds an item: as its plural, or as the head of a compound. */
const HOLDS: readonly ((word: string, head: string) => boolean)[] = [
  (word, head) => word.startsWith(head) && ENDINGS.has(word.slice(head.length)),
  (word, head) => word.endsWith(head) && !looksLike(word, head),
];

/** The longest item one word holds; of the same length, the household's. */
function ofWord(word: string, own: Table): Recognised | undefined {
  for (const holds of HOLDS) {
    const mine = own.heads.find((head) => holds(word, head));
    const usual = USUAL.heads.find((head) => holds(word, head));
    if (mine !== undefined && mine.length >= (usual?.length ?? 0)) {
      return { categoryId: own.byKey.get(mine) as string, own: true };
    }
    if (usual !== undefined) return { categoryId: USUAL.byKey.get(usual) as string, own: false };
  }
  return undefined;
}

/**
 * What a name is recognised as, from the usual items and the household's own words. Tried in this
 * order: the longest run of the name's words that is an item (of the same length the household's,
 * then the last such run); then, from the last word to the first, the item a word is a plural of,
 * or the longest item a word ends with (the head of a German compound: "Vollmilch" is milk).
 */
export function recognise(
  name: string,
  own: readonly CategoryWords[] = [],
): Recognised | undefined {
  const mine = tableOf(own.flatMap((c) => c.words.map((word) => [word, c.categoryId] as const)));
  const all = words(sortKey(name));
  for (let length = all.length; length >= 1; length -= 1) {
    for (const table of [mine, USUAL]) {
      for (let start = all.length - length; start >= 0; start -= 1) {
        const categoryId = table.byKey.get(all.slice(start, start + length).join(' '));
        if (categoryId !== undefined) return { categoryId, own: table === mine };
      }
    }
  }
  for (let i = all.length - 1; i >= 0; i -= 1) {
    const hit = ofWord(all[i] ?? '', mine);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

/** The category of the usual item a name means, if any, without the household's own words. */
export const usualCategory = (name: string): string | undefined => recognise(name)?.categoryId;

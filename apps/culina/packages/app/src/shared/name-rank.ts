// The order of a search over ingredient names, for a cook who types one word: the food itself
// before what is made of it. "egg" gives Egg before Dried egg noodles, "potato" Potatoes before
// Potato flour. Which records match is `matchesAnyName` (./names.ts) and, beyond it, every word of
// the text beginning a word of one name, in any order ("coconut oil" finds "Oil, coconut"). Pure.
import type { Lang } from '@culina/engine';
import { displayName, fold, searchableNames, type Named } from './names';

const wordsOf = (text: string): string[] =>
  fold(text)
    .split(/[^\p{L}\p{N}%]+/u)
    .filter(Boolean);

/** The endings that make a plural, by language of the name; umlauts are dropped by `fold`. */
const PLURAL: Readonly<Record<string, readonly string[]>> = {
  en: ['s', 'es'],
  de: ['n', 'en', 'e', 'er', 's'],
};

/** Whether two words are the same but for singular and plural: "potato" and "potatoes", "berry" and "berries". */
const alike = (a: string, b: string, lang: string): boolean => {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  // "Eis" (ice cream) is no plural of "Ei": the German s stands after longer words (Avocados).
  if (lang === 'de' && short.length < 3 && long === `${short}s`) return false;
  if ((PLURAL[lang] ?? []).some((ending) => short + ending === long)) return true;
  return lang === 'en' && short.endsWith('y') && `${short.slice(0, -1)}ies` === long;
};

/**
 * How well a name answers the text, 0 is best: the name itself, singular or plural alike; a name
 * that begins with the text as whole words; one that begins with its letters; every word of the text
 * beginning a word of the name; the text somewhere inside. Undefined: no match.
 */
const rankOf = (text: string, name: string, lang: string): number | undefined => {
  const asked = wordsOf(text);
  const has = wordsOf(name);
  if (asked.length === 0) return undefined;
  if (asked.every((word, i) => has[i] !== undefined && alike(word, has[i], lang)))
    return asked.length === has.length ? 0 : 1;
  if (fold(name).startsWith(fold(text))) return 2;
  if (asked.every((word) => has.some((w) => w.startsWith(word)))) return 3;
  return fold(name).includes(fold(text)) ? 4 : undefined;
};

/**
 * Added to the rank of a name in the other language that only begins with or contains the letters:
 * a chance hit comes after every hit in the cook's own language ("ham" is not the parsnip, whose
 * German alias is Hammelmöhre). A whole word of the other language counts in full ("porree").
 */
const FOREIGN = 3;

/** Where a record stands in the list of a search: compared field by field, smaller first. */
export interface NameRank {
  rank: number;
  /** 0 when the shown name matches that well, 1 when only another name does. */
  other: 0 | 1;
  /** The length of the shown name: the plain food has the short one. */
  length: number;
}

/** The best rank over every name of the record; undefined when none matches. */
export const nameRank = (record: Named, text: string, lang: Lang): NameRank | undefined => {
  const shown = displayName(record, lang);
  let best: NameRank | undefined;
  for (const name of [{ lang, name: shown }, ...searchableNames(record)]) {
    const own = rankOf(text, name.name, name.lang);
    const rank = own !== undefined && own > 1 && name.lang !== lang ? own + FOREIGN : own;
    if (rank === undefined || (best !== undefined && best.rank <= rank)) continue;
    best = { rank, other: name.name === shown ? 0 : 1, length: shown.length };
  }
  return best;
};

/**
 * @param kinds - Whether each has kinds under it. Of two that only share another name with the text,
 *   the group is the food itself: "paprika" is the vegetable before the powder.
 */
export const compareNameRank = (
  a: NameRank,
  b: NameRank,
  kinds: { a: boolean; b: boolean },
): number =>
  a.rank - b.rank ||
  a.other - b.other ||
  (a.rank === 0 && a.other === 1 ? Number(kinds.b) - Number(kinds.a) : 0) ||
  a.length - b.length;

// An amount typed before the name in the add field: "2 kg potatoes"
// (docs/engine-rules.md#an-amount-typed-before-the-name).
import { recognise, sortKey } from '@nexumia-de/list';

export interface TypedEntry {
  name: string;
  /** As typed, only with single spaces; absent when the text starts with none. */
  amount?: string;
}

/** Words that measure or count, as sort keys (lower case, no accents, "ß" as "ss"). */
const UNITS = new Set(
  [
    'g gr gramm gram grams kg kilo kilos kilogramm kilogram kilograms',
    'l liter litre liters litres ml milliliter millilitre cl dl',
    'pfund pound pounds lb lbs oz ounce ounces pint pints',
    'x × mal stuck stucke stk pcs pc piece pieces dutzend dozen paar pair pairs',
    'packung packungen pkg pck packchen packet packete packets pack packs paket pakete',
    'package packages flasche flaschen bottle bottles dose dosen can cans tin tins',
    'glas glaser jar jars becher tub tubs tasse tassen cup cups beutel bag bags tute tuten',
    'sack sacke netz netze net nets kiste kisten crate crates kasten box boxes',
    'karton kartons carton cartons bund bunch bunches kopf kopfe head heads zehe zehen clove cloves',
    'stange stangen stick sticks tube tuben tubes tafel tafeln bar bars',
    'rolle rollen roll rolls scheibe scheiben slice slices laib laibe loaf loaves',
  ].flatMap((line) => line.split(' ')),
);

const FRACTION = '[½¼¾⅓⅔⅛]';
const NUMBER = `(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:[.,]\\d+)?\\s?${FRACTION}?|${FRACTION})`;
/** "2", "1,5", "1/2", "1½", "2-3". */
const COUNT = `${NUMBER}(?:\\s?[-–]\\s?${NUMBER})?`;
/** A count, "3 x 500" too, then the word after it, which may touch the number ("500g", "3x"). */
const WITH_UNIT = new RegExp(`^((?:\\d+\\s?[x×]\\s?)?${COUNT})\\s?([\\p{L}×]+)\\.?\\s+(.+)$`, 'u');
const BARE = new RegExp(`^(${COUNT})\\s+(.+)$`, 'u');

/** What is left must read as a name: it starts with a letter, or with a digit after a unit. */
const isName = (rest: string): boolean => /^[\p{L}\p{N}]/u.test(rest);

/**
 * Takes the amount off the front of what was typed: a number with a unit or a word that counts
 * ("2 kg", "500g", "3x", "2 Packungen"). A number alone counts only before a thing that is known,
 * one word that means a usual item or an earlier entry's name, so that "6 eggs" are six and
 * "7 Up" stays a name. Where nothing would be left as the name, the text is the name.
 * @param earlier - The names of the household's entries.
 */
export function splitAmount(typed: string, earlier: readonly string[] = []): TypedEntry {
  const text = typed.trim().replace(/\s+/g, ' ');
  const measured = WITH_UNIT.exec(text);
  if (measured !== null && UNITS.has(sortKey(measured[2] ?? ''))) {
    const rest = measured[3] ?? '';
    // "2 cans of beans"
    const name = rest.replace(/^of\s+/i, '');
    if (isName(name)) {
      return { name, amount: text.slice(0, text.length - rest.length).trim() };
    }
  }
  const counted = BARE.exec(text);
  if (counted !== null) {
    const name = counted[2] ?? '';
    const known =
      earlier.some((other) => sortKey(other) === sortKey(name)) ||
      (/^\p{L}\S*$/u.test(name) && recognise(name) !== undefined);
    if (known) return { name, amount: counted[1] ?? '' };
  }
  return { name: text };
}

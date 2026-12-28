// Reading an amount as the hand-over wrote it on the shopping list (`listAmountText`, ./lines.ts),
// whichever language the app was in then: "3 Stück" and "3 pcs" are one amount, "7,5 g" and "7.5 g"
// too. Only the words and the decimal mark are read; nothing is converted or added up, so "1 kg" is
// not "1000 g", and a text a person typed that is none of ours is compared as it is. Pure.
import { unitNamesDe, unitNamesEn } from '../shared/unit-names';

/** Several amounts of one entry stand side by side (rule 5 of the list package). */
const JOIN = ' + ';

/** The unit of each visible name, in both languages; one piece and several are one unit. */
const UNIT_OF: ReadonlyMap<string, string> = new Map(
  [unitNamesEn, unitNamesDe].flatMap((names) =>
    Object.entries(names).map(([id, name]): [string, string] => [
      name,
      id === 'count-one' ? 'count' : id,
    ]),
  ),
);

/** One amount without its language: "7,5 TL" is "7.5 tsp"; other texts as they are. */
const readPart = (part: string): string => {
  const text = part.trim();
  const [, figure, name] = /^(\S+) (.+)$/.exec(text) ?? [];
  const unit = name === undefined ? undefined : UNIT_OF.get(name);
  if (figure === undefined || unit === undefined) return text;
  return `${figure.replace(/^(\d+),(\d+)$/, '$1.$2')} ${unit}`;
};

const partsOf = (text: string): string[] => text.split(JOIN).map(readPart);

/** Whether two amounts are the same, in whichever language each is written. */
export const sameAmount = (a: string, b: string): boolean =>
  partsOf(a).join(JOIN) === partsOf(b).join(JOIN);

/** Whether every part of an amount stands in the amount of an entry ("300 g" in "200 g + 300 g"). */
export const standsIn = (amount: string, listed: string): boolean => {
  const there = new Set(partsOf(listed));
  return partsOf(amount).every((part) => there.has(part));
};

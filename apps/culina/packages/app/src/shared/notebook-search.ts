// The search over what is in the notebook, by every name a record has: the picker of the editors and
// the stock's quick entry. What the notebook has is left out of the catalogue section below these
// lists, so a food found there once by another name has to be found here by it too. Pure.
import { fold, matchesAnyName, matchingNames, withEnglishNames } from './names';
import type { Named, NameOf } from './names';

/** A row of such a list. */
export interface NotebookItem {
  /** The name shown, in the app's language. */
  name: string;
  /** The ingredient behind the row; without one (a component) the shown name is its only name. */
  record?: Named & { id: string };
}

/** A row found, with the name it was found by when the shown one does not have the text. */
export type FoundItem<T> = T & { through?: NameOf };

/** The catalogue's entry of today for an id; undefined for the cook's own and before it is loaded. */
export type Shipped = (id: string) => Named | undefined;

/**
 * The rows with a name that contains the text, in the order given: those whose shown name has it
 * first, then those found by another name. An empty text keeps all.
 */
export const searchNotebook = <T extends NotebookItem>(
  items: readonly T[],
  text: string,
  shipped: Shipped,
): FoundItem<T>[] => {
  const needle = fold(text);
  if (needle === '') return [...items];
  const byShown: FoundItem<T>[] = [];
  const byOther: FoundItem<T>[] = [];
  for (const item of items) {
    if (matchesAnyName({ name: item.name }, text)) byShown.push(item);
    else if (item.record !== undefined) {
      const [through] = matchingNames(withEnglishNames(item.record, shipped(item.record.id)), text);
      if (through !== undefined) byOther.push({ ...item, through });
    }
  }
  return [...byShown, ...byOther];
};

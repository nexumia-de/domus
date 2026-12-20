// "This can become": the dishes that use what is in the pan, for "I have …" (docs/behaviour.md,
// Cooking now). A dish uses a pan ingredient when one of its lines is that ingredient, a group
// above it or a member below it (`ancestors` gives the chain of an id, itself first). Ranked by how
// many pan ingredients the dish uses, then in the order of the list. No stock, no shopping. Pure.
import type { DishEntry } from '../browse/entry';

export interface Becomes {
  entry: DishEntry;
  /** How many of the pan ingredients the dish uses. */
  uses: number;
}

/**
 * @param lines - The ingredient ids of each dish's lines, by entry key.
 * @param pan - The ingredient ids in the pan.
 * @param ancestors - An id and the groups above it, itself first.
 * @param limit - At most this many dishes.
 */
export const canBecome = (
  entries: readonly DishEntry[],
  lines: ReadonlyMap<string, readonly string[]>,
  pan: readonly string[],
  ancestors: (id: string) => readonly string[],
  limit: number,
): Becomes[] => {
  if (pan.length === 0) return [];
  const chains = new Map<string, readonly string[]>();
  const chain = (id: string): readonly string[] => {
    let c = chains.get(id);
    if (c === undefined) chains.set(id, (c = ancestors(id)));
    return c;
  };
  const found: Becomes[] = [];
  for (const entry of entries) {
    const ids = lines.get(entry.key) ?? [];
    const uses = pan.filter((p) =>
      ids.some((l) => chain(p).includes(l) || chain(l).includes(p)),
    ).length;
    if (uses > 0) found.push({ entry, uses });
  }
  return found.sort((a, b) => b.uses - a.uses).slice(0, limit);
};

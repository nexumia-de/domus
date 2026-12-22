// "This can become": the dishes that use what is in the pan, for "I have …" (docs/behaviour.md,
// Cooking now). A dish uses a pan ingredient when one of its lines is that ingredient, a group
// above it or a member below it (`ancestors` gives the chain of an id, itself first). What counts is
// how much of the dish the pan covers: the lines the kitchen has anyway (staples, water) are left
// out, and a dish is offered only when the pan covers at least `MIN_SHARE` of the rest of its
// distinct ingredients, so two vegetables do not make a pot roast. Ranked by how well dish and pan
// match (the share of the dish covered times the share of the pan used, so a dish that uses the
// whole pan comes before one that uses one egg of it), then by the share, then in the order of the
// list. No shopping. Pure.
import type { DishEntry } from '../browse/entry';

export interface Becomes {
  entry: DishEntry;
  /** How many of the pan ingredients the dish uses. */
  uses: number;
  /** The share of the dish's distinct ingredients the pan covers, 0 to 1. */
  share: number;
}

/** The least share of a dish's ingredients the pan must cover (the project's own judgement). */
export const MIN_SHARE = 0.5;

/**
 * @param lines - The ingredient ids of each dish's lines, by entry key.
 * @param pan - The ingredient ids in the pan.
 * @param ancestors - An id and the groups above it, itself first.
 * @param limit - At most this many dishes.
 * @param kitchen - What the kitchen has anyway (the staples, water): such a line counts for neither
 *   side of the share.
 * @param minor - A seasoning or a garnish (parsley, lemon juice): counts for neither side unless the
 *   pan names it, so the one dish named after a pan of mushrooms is not lost for its parsley.
 */
export const canBecome = (
  entries: readonly DishEntry[],
  lines: ReadonlyMap<string, readonly string[]>,
  pan: readonly string[],
  ancestors: (id: string) => readonly string[],
  limit: number,
  kitchen: readonly string[] = [],
  minor: (id: string) => boolean = () => false,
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
    const meets = (p: string, l: string): boolean => chain(p).includes(l) || chain(l).includes(p);
    const ids = [...new Set(lines.get(entry.key) ?? [])].filter(
      (l) =>
        pan.some((p) => meets(p, l)) ||
        (!minor(l) && !kitchen.some((k) => chain(k).includes(l) || chain(l).includes(k))),
    );
    if (ids.length === 0) continue;
    const uses = pan.filter((p) => ids.some((l) => meets(p, l))).length;
    const share = ids.filter((l) => pan.some((p) => meets(p, l))).length / ids.length;
    if (uses > 0 && share >= MIN_SHARE) found.push({ entry, uses, share });
  }
  const fit = (b: Becomes): number => b.share * (b.uses / pan.length);
  return found.sort((a, b) => fit(b) - fit(a) || b.share - a.share).slice(0, limit);
};

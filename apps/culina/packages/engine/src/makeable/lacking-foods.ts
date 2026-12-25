// What a list of lines lacks, counted by food and not by line (issue 302): breadcrumbs for the mass
// and for the coating are one thing to get. The finder counts with it and the app names with it, so
// "lacks 2" and the names beside it cannot disagree. The shopping list's reading
// (../handover/reading.ts) groups by food as well, with the amounts to buy. Pure.
import { lacks } from './evaluate';
import type { MakeableLineReport } from './types';

/** Two lacking lines of one food: the first, needing both amounts where both are short of the same stock. */
function together(a: MakeableLineReport, b: MakeableLineReport): MakeableLineReport {
  const addable =
    a.status === 'short' &&
    b.status === 'short' &&
    a.need !== undefined &&
    a.need.unit === b.need?.unit &&
    a.have?.value === b.have?.value;
  return addable && a.need !== undefined && b.need !== undefined
    ? { ...a, need: { value: a.need.value + b.need.value, unit: a.need.unit } }
    : a;
}

/**
 * The required lines that are missing or short, one per ingredient or component, in the order of
 * the lines. A role of a ratio without an ingredient stands for itself (a role is there once).
 */
export function lackingFoods(lines: readonly MakeableLineReport[]): MakeableLineReport[] {
  const byFood = new Map<string, MakeableLineReport>();
  for (const line of lines) {
    if (line.optional || !lacks(line.status)) continue;
    const food = line.ref === undefined ? `line:${line.index}` : `${line.ref.kind}:${line.ref.id}`;
    const known = byFood.get(food);
    byFood.set(food, known === undefined ? line : together(known, line));
  }
  return [...byFood.values()];
}

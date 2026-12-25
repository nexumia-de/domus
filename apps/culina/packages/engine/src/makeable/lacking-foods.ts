// What a list of lines lacks, counted by food and not by line (issue 302): breadcrumbs for the mass
// and for the coating are one thing to get. The finder counts with it and the app names with it, so
// "lacks 2" and the names beside it cannot disagree. The shopping list's reading
// (../handover/reading.ts) groups by food as well, with the amounts to buy; both take need and
// stock of a food from ./food-need.ts. Pure.
import { lacks } from './evaluate';
import { foodNeed, lackingNeed } from './food-need';
import type { MakeableLineReport } from './types';

/** A role of a ratio without an ingredient stands for itself (a role is there once). */
const foodOf = (line: MakeableLineReport): string =>
  line.ref === undefined ? `line:${line.index}` : `${line.ref.kind}:${line.ref.id}`;

/** The required lines, and those inside the sub-components that are made from them. */
const required = (lines: readonly MakeableLineReport[]): MakeableLineReport[] =>
  lines.flatMap((l) =>
    l.optional ? [] : l.source === 'made' && l.parts !== undefined ? required(l.parts) : [l],
  );

/**
 * The required lines that are missing or short, one per ingredient or component, in the order of
 * the lines. A short one has the need and the stock of all lines of its food in its unit
 * (`foodNeed`). A component that cannot be made is named itself; its lines are not looked at.
 */
export function lackingFoods(lines: readonly MakeableLineReport[]): MakeableLineReport[] {
  const byFood = new Map<string, MakeableLineReport>();
  for (const line of lines) {
    if (line.optional || !lacks(line.status)) continue;
    const food = foodOf(line);
    if (!byFood.has(food)) byFood.set(food, line);
  }
  if (![...byFood.values()].some((l) => l.status === 'short')) return [...byFood.values()];
  const all = required(lines);
  return [...byFood].map(([food, line]) => {
    const unit = line.status === 'short' ? lackingNeed(line)?.unit : undefined;
    if (unit === undefined) return line;
    const { need, have } = foodNeed(
      all.filter((l) => foodOf(l) === food),
      unit,
    );
    return { ...line, need: { value: need, unit }, have: { value: have, unit } };
  });
}

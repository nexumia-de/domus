// Which lines of a dish lack, read from the finder's report of the dish (`dishReport`,
// `classicReport`), never judged again: without the list package, so that a screen can say how
// many lack without carrying the list's rules and data (the dish page's offer, roadmap goal 11).
// A line lacks when it is `missing` or `short`; a line that is there by substitution, through a
// group or a whole, an optional line and the kitchen's water do not (water always reports
// `have`). Its need still counts where another line is short of the same stock. Pure.
import type { HouseholdMeasure } from '../amounts/round';
import type { Amount, UnitId } from '../amounts/types';
import type { ComponentRef } from '../components/types';
import { foodKey, foodNeeds, lackingNeed } from '../makeable/food-need';
import type { MakeableLineReport } from '../makeable/types';

/** The finder's report of one dish: its name and a report per line. */
export interface LackingReport {
  name: string;
  lines: readonly MakeableLineReport[];
  /** The names of lines without a catalogue ingredient (a classic's `wanted` lines). */
  notInCatalogue?: readonly string[];
  /** Per top-level line (by `index`), the spoon or cup the source wrote (`classicReport`). */
  measures?: readonly (HouseholdMeasure | undefined)[];
}

/** One catalogue ingredient that lacks, with what lacks of it per unit (none when unknown). */
export interface LackingItem {
  /** An ingredient (`kind: 'ingredient'`). */
  ref: ComponentRef;
  amounts: { amount: Amount; measure?: HouseholdMeasure }[];
}

export interface LackingItems {
  /** One per catalogue ingredient that lacks, in the order of the dish's lines. */
  items: LackingItem[];
  /**
   * Names without a catalogue ingredient: the lines the catalogue lacks and a component that
   * lacks without lines of its own to look at.
   */
  free: string[];
}

const lacks = (line: MakeableLineReport): boolean =>
  line.status === 'missing' || line.status === 'short';

/** A required line of an ingredient, with the spoon or cup the source wrote for it. */
interface FoodLine {
  line: MakeableLineReport;
  measure?: HouseholdMeasure;
}

/** What lacks of one ingredient per unit, in the order of its lacking lines. */
function amountsOf(
  ref: ComponentRef,
  lines: readonly FoodLine[],
  needs: ReturnType<typeof foodNeeds>,
): LackingItem['amounts'] {
  const units = new Map<UnitId, HouseholdMeasure | undefined>();
  for (const { line, measure } of lines) {
    const unit = lackingNeed(line)?.unit;
    if (unit !== undefined) units.set(unit, units.get(unit) ?? measure);
  }
  return [...units].map(([unit, measure]) => {
    const { need, have } = needs(foodKey(ref), unit);
    return {
      amount: { value: need - have, unit },
      ...(measure === undefined ? {} : { measure }),
    };
  });
}

/**
 * What a dish lacks: one item per catalogue ingredient (amounts of one ingredient in one unit
 * added up, less what is there of it once; other units beside them), and the free names. A stock
 * item that two ingredients could use is taken off one of them. A line that is there by itself
 * counts only where another line is short of the same stock (`foodNeeds`), also inside a
 * sub-component that is made. A sub-component that could not be made gives the lines it lacks.
 * @param nameOf - The name of a component without lines to look at, for `free`.
 */
export function lackingItems(
  report: LackingReport,
  nameOf: (ref: ComponentRef) => string,
): LackingItems {
  /** The required lines of ingredients, in order, and the same by ingredient. */
  const all: MakeableLineReport[] = [];
  const byId = new Map<string, FoodLine[]>();
  /** The ingredients that lack, in the order of their first lacking line. */
  const lacking = new Map<string, ComponentRef>();
  const free: string[] = [...(report.notInCatalogue ?? [])];
  const walk = (lines: readonly MakeableLineReport[], top: boolean): void => {
    for (const line of lines) {
      if (line.optional) continue;
      if (line.parts !== undefined && line.parts.length > 0) {
        walk(line.parts, false);
        continue;
      }
      const ref = line.ref;
      if (ref === undefined) continue;
      if (ref.kind !== 'ingredient') {
        if (lacks(line)) free.push(nameOf(ref));
        continue;
      }
      const measure = top ? report.measures?.[line.index] : undefined;
      const known = byId.get(ref.id) ?? [];
      known.push({ line, ...(measure === undefined ? {} : { measure }) });
      byId.set(ref.id, known);
      all.push(line);
      if (lacks(line) && !lacking.has(ref.id)) lacking.set(ref.id, ref);
    }
  };
  walk(report.lines, true);
  const needs = foodNeeds(all);
  const items = [...lacking].map(([id, ref]) => ({
    ref,
    amounts: amountsOf(ref, byId.get(id) ?? [], needs),
  }));
  return { items, free: [...new Set(free)] };
}

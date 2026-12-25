// What the lines of a dish need of each food, and what is there for it: the finder judges every
// line against the whole stock (issue 331), so one item can stand behind two lines, also of two
// foods (butter and salted butter, issue 336). The rows' numbers (./lacking-foods.ts) and the
// shopping list's (../handover/reading.ts) both come from here, so they cannot disagree. Pure.
import type { Amount, UnitId } from '../amounts/types';
import type { ComponentRef } from '../components/types';
import type { MakeableLineReport } from './types';

/** The need of a lacking line; none when unknown or, for `short`, not comparable with the stock. */
export function lackingNeed(line: MakeableLineReport): Amount | undefined {
  if (line.status !== 'missing' && line.status !== 'short') return undefined;
  if (line.status === 'short' && line.have?.unit !== line.need?.unit) return undefined;
  return line.need;
}

/** The food a line or a stock item names, as a key. */
export const foodKey = (ref: ComponentRef): string => `${ref.kind}:${ref.id}`;

/** A line that names a food and lacks some of it in a unit that can be compared. */
interface Lacking {
  food: string;
  line: MakeableLineReport;
  need: Amount;
}

/**
 * The food each stock item is taken off: of the foods that are short and could use it, the one the
 * item is itself, else the first in the order of the lines.
 */
function ownersOf(short: readonly Lacking[]): ReadonlyMap<string, string> {
  const owners = new Map<string, string>();
  for (const { food, line } of short) {
    for (const { itemId, ref } of line.holds ?? []) {
      if (!owners.has(itemId) || foodKey(ref) === food) owners.set(itemId, food);
    }
  }
  return owners;
}

/**
 * What the lines that are there by themselves take of the stock a short food counts on, per food
 * and unit. Each uses up first what no short line wants. The need counts with the food its items
 * went to: butter 10 g and 80 g with 20 g in stock need 90 g (issue 334), whichever of the two is
 * the salted one. A line in another unit than that food's short lines is left out.
 */
function takenBeside(
  lines: readonly MakeableLineReport[],
  short: readonly Lacking[],
  owners: ReadonlyMap<string, string>,
): (food: string, unit: UnitId) => number {
  const shortIn = new Set(short.map((s) => `${s.need.unit} ${s.food}`));
  const taken = new Map<string, number>();
  /** The part of an item no short line wants that is used up, from 0 to 1 (units can differ). */
  const used = new Map<string, number>();
  for (const { status, need, holds = [] } of lines) {
    if (need === undefined || (status !== 'have' && status !== 'have-by-substitution')) continue;
    const key = holds
      .flatMap((h) => {
        const owner = owners.get(h.itemId);
        return owner === undefined ? [] : [`${need.unit} ${owner}`];
      })
      .find((k) => shortIn.has(k));
    let rest = need.value;
    for (const { itemId, value } of holds) {
      if (owners.has(itemId) || value <= 0) continue;
      const before = used.get(itemId) ?? 0;
      const takes = Math.min(rest, value * (1 - before));
      used.set(itemId, before + takes / value);
      rest -= takes;
    }
    if (key !== undefined) taken.set(key, (taken.get(key) ?? 0) + rest);
  }
  return (food, unit) => taken.get(`${unit} ${food}`) ?? 0;
}

/**
 * What the lines of a dish need of each food that lacks, and the stock of it, each item taken off
 * one food only. Within one food, lines in different units are each asked less the whole stock.
 * @param lines - The required lines of the dish, those that are there included.
 * @returns For a food (`foodKey`) and a unit, the need of its lines that lack, with what other
 *   lines take of its stock, and what is there.
 */
export function foodNeeds(
  lines: readonly MakeableLineReport[],
): (food: string, unit: UnitId) => { need: number; have: number } {
  const lacking = lines.flatMap((line): Lacking[] => {
    const need = lackingNeed(line);
    return line.ref === undefined || need === undefined
      ? []
      : [{ food: foodKey(line.ref), line, need }];
  });
  const short = lacking.filter((l) => l.line.status === 'short');
  const owners = ownersOf(short);
  const beside = takenBeside(lines, short, owners);
  return (food, unit) => {
    const of = (l: Lacking): boolean => l.food === food && l.need.unit === unit;
    const items = new Map(
      short
        .filter(of)
        .flatMap((l) => l.line.holds ?? [])
        .filter((h) => owners.get(h.itemId) === food)
        .map((h) => [h.itemId, h.value]),
    );
    return {
      need: lacking.filter(of).reduce((sum, l) => sum + l.need.value, beside(food, unit)),
      have: [...items.values()].reduce((sum, value) => sum + value, 0),
    };
  };
}

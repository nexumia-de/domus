// What several lines of one food need together, and what is there for them: the finder judges every
// line against the whole stock (issue 331), so one item can stand behind two lines. The rows'
// numbers (./lacking-foods.ts) and the shopping list's (../handover/reading.ts) both come from
// here, so they cannot disagree. Pure.
import type { Amount, UnitId } from '../amounts/types';
import type { MakeableLineReport } from './types';

/** The need of a lacking line; none when unknown or, for `short`, not comparable with the stock. */
export function lackingNeed(line: MakeableLineReport): Amount | undefined {
  if (line.status !== 'missing' && line.status !== 'short') return undefined;
  if (line.status === 'short' && line.have?.unit !== line.need?.unit) return undefined;
  return line.need;
}

/**
 * What is there for the short lines of one food, each stock item counted once. Lines of different
 * states can name different items. Where two lines share only some of their items, the report does
 * not say how much is in which, and the larger stock counts: rather too much on the list than too
 * little.
 */
function stockOnce(short: readonly MakeableLineReport[]): number {
  const counted = new Set<string>();
  let sum = 0;
  const value = (line: MakeableLineReport): number => line.have?.value ?? 0;
  for (const line of [...short].sort((a, b) => value(b) - value(a))) {
    if (line.items.some((id) => counted.has(id))) continue;
    for (const id of line.items) counted.add(id);
    sum += value(line);
  }
  return sum;
}

/** Whether a line that is there by itself takes only stock a short line counts on as well. */
const takesFrom = (line: MakeableLineReport, short: readonly MakeableLineReport[]): boolean =>
  (line.status === 'have' || line.status === 'have-by-substitution') &&
  line.items.length > 0 &&
  short.some((s) => line.items.every((id) => s.items.includes(id)));

/**
 * The need in one unit of the lines of one food that lack, and the stock of the short ones. The
 * need of a line that is there by itself counts too once another line is short of the same stock:
 * butter 10 g and 80 g with 20 g in stock need 90 g (issue 334).
 * @param lines - The required lines of one food, those that are there included.
 */
export function foodNeed(
  lines: readonly MakeableLineReport[],
  unit: UnitId,
): { need: number; have: number } {
  const lacking = lines.filter((l) => lackingNeed(l)?.unit === unit);
  const short = lacking.filter((l) => l.status === 'short');
  const beside = lines.filter((l) => l.need?.unit === unit && takesFrom(l, short));
  return {
    need: [...lacking, ...beside].reduce((sum, l) => sum + (l.need?.value ?? 0), 0),
    have: stockOnce(short),
  };
}

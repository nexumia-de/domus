// What a dish's page remembers of a line it handed over: the amount the list has for it and the
// amount that was asked for. The two differ when the list had the line already with another amount
// and kept it (`already`), so a line counts as "on the list as needed now" by what the list holds,
// never by what was asked. An entry several dishes share ("200 g + 300 g") holds for this dish what
// this dish put on it. The one rule for the offer, the confirmation (../screens/hand-over/) and the
// message after it (./words.ts), so that they cannot contradict each other. Pure.
import type { HandOverLine } from '@nexumia-de/list';
import { sameAmount, standsIn } from './amount-text';

export interface HandedLine {
  /** The amount the list has for this dish ("" for none). */
  held: string;
  /** The amount the last hand-over asked for ("" for none). */
  asked: string;
}

/**
 * The amount an entry holds for this dish: what the dish put on it, as long as that still stands
 * in the entry's amount; else (edited since, or written before the list kept it) the whole amount.
 * Finding the amount needed among the parts would prove nothing: it may be another dish's.
 */
const heldFor = ({ listed = '', handed }: Pick<HandOverLine, 'listed' | 'handed'>): string =>
  handed !== undefined && standsIn(handed, listed) ? handed : listed;

/**
 * A line after a hand-over.
 * @param line - What happened to it.
 * @param amount - The amount it was handed over with. A line without one is satisfied by whatever
 *   amount the list has.
 */
export const handedLine = (
  line: Pick<HandOverLine, 'outcome' | 'listed' | 'handed'>,
  amount: string | undefined,
): HandedLine => {
  const asked = amount?.trim() ?? '';
  const held = line.outcome === 'already' && asked !== '' ? heldFor(line) : asked;
  return { held, asked };
};

/** Whether the list has the line with the amount needed now. */
export const heldAsNeeded = (line: HandedLine | undefined, needed: string): boolean =>
  line !== undefined && sameAmount(line.held, needed);

/**
 * Whether handing the line over at this amount would only say "already" once more: the list has
 * it so, or has answered this very amount with another one.
 */
export const answered = (line: HandedLine | undefined, needed: string): boolean =>
  heldAsNeeded(line, needed) || (line !== undefined && sameAmount(line.asked, needed));

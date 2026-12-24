// What a dish's page remembers of a line it handed over: the amount the list has for it and the
// amount that was asked for. The two differ when the list had the line already with another amount
// and kept it (`already`), so a line counts as "on the list as needed now" by what the list holds,
// never by what was asked. Pure; the offer and the confirmation (../screens/hand-over/) read it.
import type { HandOverLine } from '@nexumia-de/list';

export interface HandedLine {
  /** The amount the list has for this dish ("" for none). */
  held: string;
  /** The amount the last hand-over asked for ("" for none). */
  asked: string;
}

/**
 * A line after a hand-over.
 * @param line - What happened to it.
 * @param amount - The amount it was handed over with. A line without one is satisfied by whatever
 *   amount the list has, as the message after the hand-over sees it (`handOverSaid`).
 */
export const handedLine = (
  line: Pick<HandOverLine, 'outcome' | 'listed'>,
  amount: string | undefined,
): HandedLine => {
  const asked = amount?.trim() ?? '';
  const held = line.outcome === 'already' && asked !== '' ? (line.listed ?? '') : asked;
  return { held, asked };
};

/** Whether the list has the line with the amount needed now. */
export const heldAsNeeded = (line: HandedLine | undefined, needed: string): boolean =>
  line !== undefined && line.held === needed;

/**
 * Whether handing the line over at this amount would only say "already" once more: the list has
 * it so, or has answered this very amount with another one.
 */
export const answered = (line: HandedLine | undefined, needed: string): boolean =>
  heldAsNeeded(line, needed) || line?.asked === needed;

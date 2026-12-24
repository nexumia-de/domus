// What the cook reads of a hand-over (the dish page's offer, the message after it and Undo), from
// the counts and the result of `handOver` and `undoHandOver`. Words only, in the language of the
// strings passed in; no rule of the list here. Every sentence says what the list holds afterwards.
// The summary and Undo's sentence are the shared list package's, which Mixtura says too; the offer
// and the amounts that differ are Culina's.
import { handOverSummary, type HandOverLine } from '@nexumia-de/list';
import type { handOverStrings } from '../strings-handover';
import { handedLine, heldAsNeeded } from './handed';

type Words = typeof handOverStrings;

/**
 * The offer under the ingredients, or nothing when nothing lacks (or it cannot be judged).
 * `listed` of the `count` lines are on the list from this page; all of them: no button.
 * `stocked` is false while the household keeps nothing in its stock: every line lacks then, so
 * the words say what the dish needs, not what the stock lacks.
 */
export const offerText = (
  count: number | undefined,
  w: Words,
  listed = 0,
  stocked = true,
): { text: string; button: boolean } | undefined => {
  if (count === undefined || count <= 0) return undefined;
  const said = stocked ? w.lacking : w.needed;
  if (listed >= count) return { text: said.done(count), button: false };
  return { text: listed > 0 ? said.some(count, listed) : said.none(count), button: true };
};

/** The message after a hand-over: the sentence for the status line and the amounts that differ. */
export interface HandOverSaid {
  text: string;
  /** One line per `already` entry that does not hold the amount asked now for this dish. */
  differences: string[];
}

export const handOverSaid = (lines: readonly HandOverLine[], w: Words): HandOverSaid => {
  const differences = lines.flatMap((l) => {
    if (l.outcome !== 'already' || l.asked === undefined) return [];
    const line = handedLine(l, l.asked);
    if (heldAsNeeded(line, line.asked)) return [];
    // Shared with another dish or a typed amount: say which part is this dish's.
    const own = line.held === (l.listed ?? '') ? undefined : line.held;
    return [w.difference(l.name, l.listed, l.asked, own)];
  });
  const text = handOverSummary(lines, w);
  return {
    text: differences.length === 0 ? text : `${text} ${w.differ(differences.length)}`,
    differences,
  };
};

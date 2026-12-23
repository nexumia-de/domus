// Puts lines on the household's shopping list and takes them back: the collection `list` of the
// space new stock goes to, in one atomic change (all lines or none). What is written, what counts
// as already there and what Undo takes back is the shared list package's; this file brings the
// space, the clock, the ids and the toast. Nothing is kept on the screen: the list is Emptio's to
// show. Orderings: packages/list/docs/orderings.md.
import { localChange } from '@nexumia-de/hospes';
import {
  CATEGORIES,
  LIST,
  categoryWordsOf,
  handOverEdit,
  handOverSummary,
  undoHandOverEdit,
  undoSaid,
  writtenNames,
  type AddInput,
  type HandOverLine,
  type ListWrite,
  type UndoOutcome,
} from '@nexumia-de/list';
import { say } from '../shell/frame';
import type { Selection } from '../stock/spaces-rules';
import { stockState, type StockContext } from '../stock/state';
import { spaceWritten } from '../stock/written';
import { newUserId } from '../store/ids';
import { nowInstant } from '../today';
import { shoppingStrings as words } from './strings';

/** What a hand-over wrote, for Undo; it names its space, whatever is chosen meanwhile. */
interface Written {
  spaceId: string;
  writes: ListWrite[];
  names: Map<string, string>;
}

/** The last hand-over that wrote something and was not taken back. */
let last: Written | undefined;

/** The name of the space the list is in, for the screen to say; undefined with one space only. */
export const listSpace = ({ spaces, entry }: Selection): string | undefined =>
  spaces.length > 1 ? spaces.find((s) => s.id === entry)?.name : undefined;

/** Puts the lines on the list and says what happened, with Undo. Never rejects. */
export async function putOnList(context: StockContext, inputs: readonly AddInput[]): Promise<void> {
  const stock = stockState(context);
  if (stock.kind !== 'ready' || !stock.writable || inputs.length === 0) return;
  const { shared } = context.data;
  const now = context.now ?? nowInstant;
  const spaceId = stock.selection.entry;
  let lines: HandOverLine[] = [];
  let writes: ListWrite[] = [];
  try {
    const { records } = await shared.readCollection(spaceId, CATEGORIES);
    const deps = { now, newId: newUserId, words: categoryWordsOf(records) };
    await localChange(shared, spaceId, LIST, now, (stored) => {
      const { edit, outcome } = handOverEdit(stored, inputs, deps);
      ({ lines, writes } = outcome);
      return edit;
    });
  } catch {
    say(words.writeRefused);
    return;
  }
  if (writes.length > 0) {
    last = { spaceId, writes, names: writtenNames(lines) };
    spaceWritten(spaceId);
  }
  // A second tap writes nothing and its toast replaces the first one: it keeps the first's Undo.
  const undo =
    last?.spaceId === spaceId && lines.every((l) => l.id !== undefined && last?.names.has(l.id))
      ? last
      : undefined;
  say(handOverSummary(lines, words), undo && (() => void takeBack(context, undo)));
}

/** Undo: takes back what the list still holds as written and says what it left. */
async function takeBack(context: StockContext, written: Written): Promise<void> {
  const { spaceId, writes, names } = written;
  let done: UndoOutcome | undefined;
  try {
    await localChange(context.data.shared, spaceId, LIST, context.now ?? nowInstant, (stored) => {
      const { edit, outcome } = undoHandOverEdit(stored, writes);
      done = outcome;
      return edit;
    });
  } catch {
    say(words.undoRefused, () => void takeBack(context, written));
    return;
  }
  if (last === written) last = undefined;
  spaceWritten(spaceId);
  if (done) say(undoSaid(names, done, words));
}

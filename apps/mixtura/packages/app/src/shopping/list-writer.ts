// Puts lines on the household's shopping list and takes them back: the collection `list` of one
// space, in one atomic change (all lines or none). What is written, what counts as already there
// and what Undo takes back is the shared list package's; the shell (the web app's put-on-list.ts,
// the native app's session) brings the space, the clock, the ids, the words and the toast.
// Nothing is kept on the screen: the list is Emptio's to show. No DOM.
// Orderings: packages/list/docs/orderings.md.
import { localChange, type Store } from '@nexumia-de/hospes';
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
  type HandOverTexts,
  type ListWrite,
  type UndoOutcome,
} from '@nexumia-de/list';

/** Says what happened in a toast; `undo` gives it the button. */
export type Say = (text: string, undo?: () => void) => void;

export interface ListWriterDeps {
  store: Store;
  now: () => string;
  newId: () => string;
  words: Pick<HandOverTexts, 'summary' | 'undone' | 'writeRefused' | 'undoRefused'>;
  /** After each write: the space's collections want a sync cycle. */
  written: (spaceId: string) => void;
  say: Say;
}

export interface ListWriter {
  /** Puts the lines on the space's list and says what happened, with Undo. Never rejects. */
  put(deps: ListWriterDeps, spaceId: string, inputs: readonly AddInput[]): Promise<void>;
}

/** What a hand-over wrote, for Undo; it names its space, whatever is chosen meanwhile. */
interface Written {
  spaceId: string;
  writes: ListWrite[];
  names: Map<string, string>;
}

/** One per running app: it remembers the last hand-over for the Undo of a second tap. */
export function createListWriter(): ListWriter {
  /** The last hand-over that wrote something and was not taken back. */
  let last: Written | undefined;

  /** Undo: takes back what the list still holds as written and says what it left. */
  async function takeBack(deps: ListWriterDeps, written: Written): Promise<void> {
    const { spaceId, writes, names } = written;
    const { store, now, words, say } = deps;
    let done: UndoOutcome | undefined;
    try {
      await localChange(store, spaceId, LIST, now, (stored) => {
        const { edit, outcome } = undoHandOverEdit(stored, writes);
        done = outcome;
        return edit;
      });
    } catch {
      say(words.undoRefused, () => void takeBack(deps, written));
      return;
    }
    if (last === written) last = undefined;
    deps.written(spaceId);
    if (done) say(undoSaid(names, done, words));
  }

  return {
    async put(deps, spaceId, inputs) {
      const { store, now, newId, words, say } = deps;
      if (inputs.length === 0) return;
      let lines: HandOverLine[] = [];
      let writes: ListWrite[] = [];
      try {
        const { records } = await store.readCollection(spaceId, CATEGORIES);
        const plan = { now, newId, words: categoryWordsOf(records) };
        await localChange(store, spaceId, LIST, now, (stored) => {
          const { edit, outcome } = handOverEdit(stored, inputs, plan);
          ({ lines, writes } = outcome);
          return edit;
        });
      } catch {
        say(words.writeRefused);
        return;
      }
      if (writes.length > 0) {
        last = { spaceId, writes, names: writtenNames(lines) };
        deps.written(spaceId);
      }
      // A second tap writes nothing and its toast replaces the first one: it keeps the first's
      // Undo.
      const undo =
        last?.spaceId === spaceId && lines.every((l) => l.id !== undefined && last?.names.has(l.id))
          ? last
          : undefined;
      say(handOverSummary(lines, words), undo && (() => void takeBack(deps, undo)));
    },
  };
}

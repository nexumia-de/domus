// The web app's way to the household's shopping list: the space new stock goes to, the frame's
// toast and the shared database around the one writer (list-writer.ts).
import type { AddInput } from '@nexumia-de/list';
import { say } from '../shell/frame';
import type { Selection } from '../stock/spaces-rules';
import { stockState, type StockContext } from '../stock/state';
import { spaceWritten } from '../stock/written';
import { newUserId } from '../store/ids';
import { nowInstant } from '../today';
import { createListWriter } from './list-writer';
import { shoppingStrings as words } from './strings';

const writer = createListWriter();

/** The name of the space the list is in, for the screen to say; undefined with one space only. */
export const listSpace = ({ spaces, entry }: Selection): string | undefined =>
  spaces.length > 1 ? spaces.find((s) => s.id === entry)?.name : undefined;

/** Puts the lines on the list and says what happened, with Undo. Never rejects. */
export async function putOnList(context: StockContext, inputs: readonly AddInput[]): Promise<void> {
  const stock = stockState(context);
  if (stock.kind !== 'ready' || !stock.writable) return;
  await writer.put(
    {
      store: context.data.shared,
      now: context.now ?? nowInstant,
      newId: newUserId,
      words,
      written: spaceWritten,
      say,
    },
    stock.selection.entry,
    inputs,
  );
}

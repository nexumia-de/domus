// Handing what a dish lacks to the household's shopping list (roadmap goal 11): the entries go
// into the collection `list` of the space Culina uses, in one atomic change (all lines or none).
// That is not always the space Emptio shows: each app keeps its own choice of space, so with two
// spaces the result names the space written to, for the screen to say. What is written and what
// Undo takes back is the shared list package's (`handOverEdit`, `undoHandOverEdit`), which Mixtura
// uses too; Culina adds the space, several Undos of one page and a staple that is gone.
import {
  LIST,
  categoryWordsOf,
  entriesOf,
  handOverEdit,
  sameThing,
  undoHandOverEdit,
  type AddInput,
  type HandOverLine,
  type ListWrite,
  type PlanDeps,
  type UndoOutcome,
} from '@nexumia-de/list';
import type { Decision, SyncRecord } from '../shared-stock/edits';
import type { ChangeResult, StockSpace } from '../shared-stock/space';

/** What Undo needs: the space and the records written. */
export interface ListUndo {
  spaceId: string;
  writes: ListWrite[];
}

export interface HandOver {
  /** Per input, in order: its name, what happened, and the entry it is on the list as. */
  lines: HandOverLine[];
  /** The space written to, for the screen to name (it may not be the one Emptio shows). */
  space: { id: string; name: string };
  undo: ListUndo;
}

/**
 * What several Undos of one page did, per entry: the outcome of the oldest hand-over that wrote
 * it, which is the last to be taken back and leaves the entry as it ends. An entry the newer one
 * put back as it was and the older one then removed is removed.
 * @param outcomes - Newest first, in the order the Undos ran.
 */
export const finalOutcome = (outcomes: readonly UndoOutcome[]): UndoOutcome => {
  const last = new Map<string, 'removed' | 'restored' | 'changed' | 'gone' | 'bought'>();
  for (const o of outcomes) {
    const restored = new Set(o.restored);
    const gone = new Set(o.gone);
    const bought = new Set(o.bought);
    for (const key of o.undone) last.set(key, restored.has(key) ? 'restored' : 'removed');
    for (const key of o.kept)
      last.set(key, gone.has(key) ? 'gone' : bought.has(key) ? 'bought' : 'changed');
  }
  const out: UndoOutcome = { undone: [], kept: [], restored: [], gone: [], bought: [] };
  for (const [key, state] of last) {
    if (state === 'removed' || state === 'restored') out.undone.push(key);
    else out.kept.push(key);
    if (state === 'restored') out.restored.push(key);
    if (state === 'gone') out.gone.push(key);
    if (state === 'bought') out.bought.push(key);
  }
  return out;
};

/** The household's own words of the used space, as Culina last read them (rule 4). */
const withWords = (space: StockSpace, deps: PlanDeps): PlanDeps => ({
  ...deps,
  words: categoryWordsOf(space.state().categories),
});

/**
 * Puts what a dish lacks on the list of the space Culina uses, all lines in one atomic change.
 * @returns Per line whether it was added, joined an open entry or was already there for this
 *   dish, and what Undo needs; `unavailable` when there is no space or the write failed (then
 *   nothing was written).
 */
export const handOver = (
  space: StockSpace,
  inputs: readonly AddInput[],
  deps: { now: () => string; newId: () => string },
): Promise<ChangeResult<HandOver>> =>
  handOverWith(space, (records) => handOverEdit(records, inputs, withWords(space, deps)));

/**
 * What "it's gone" puts on the list for a staple: the one entry, as `handOverEdit` makes it, but
 * an open entry of the same thing is left exactly as it is (`already`, nothing written), not
 * raised or given another origin.
 */
export const goneOnListEdit = (
  records: readonly SyncRecord[],
  input: AddInput,
  deps: PlanDeps,
): Decision<{ lines: HandOverLine[]; writes: ListWrite[] }> => {
  const there = entriesOf(records).find((e) => e.bought === undefined && sameThing(e, input));
  if (there === undefined) return handOverEdit(records, [input], deps);
  return {
    edit: {},
    outcome: { lines: [{ name: input.name, outcome: 'already', id: there.id }], writes: [] },
  };
};

/** Puts a staple that is gone on the list of the space Culina uses (`goneOnListEdit`). */
export const handOverGone = (
  space: StockSpace,
  input: AddInput,
  deps: { now: () => string; newId: () => string },
): Promise<ChangeResult<HandOver>> =>
  handOverWith(space, (records) => goneOnListEdit(records, input, withWords(space, deps)));

const handOverWith = (
  space: StockSpace,
  decide: (records: readonly SyncRecord[]) => Decision<{
    lines: HandOverLine[];
    writes: ListWrite[];
  }>,
): Promise<ChangeResult<HandOver>> =>
  space.change(decide, { collection: LIST }).then((result) => {
    if (!result.ok) return result;
    const { lines, writes } = result.outcome;
    return {
      ok: true,
      spaceId: result.spaceId,
      spaceName: result.spaceName,
      outcome: {
        lines,
        space: { id: result.spaceId, name: result.spaceName },
        undo: { spaceId: result.spaceId, writes },
      },
    };
  });

/** Takes a hand-over back as far as the list still holds what it wrote (`undoHandOverEdit`). */
export const undoHandOver = (
  space: StockSpace,
  undo: ListUndo,
): Promise<ChangeResult<UndoOutcome>> =>
  space.change((records) => undoHandOverEdit(records, undo.writes), {
    collection: LIST,
    spaceId: undo.spaceId,
  });

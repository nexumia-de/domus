// "Save staples": writes the difference between the staples set up and the ones ticked, and gives
// one Undo for the whole save. Each step of the Undo goes to the space its write went to: the used
// one may be another by then, chosen in this tab or in another (issue 242).
import { adoptEntry } from '../../catalogue/adopt';
import {
  listGoneStaples,
  listStock,
  restoreStock,
  saveStockItem,
  stockOf,
  tick,
  untick,
} from '../../notebook';
import type { IngredientRecord } from '../../records';
import { isBareStaple, stapleIds } from '../../stock/staples';
import type { Result } from '../../store/types';

type Undo = () => Promise<Result>;

/** Undoes every step; gives the first one that failed, a thing already out of the stock aside. */
const undoAll = async (steps: readonly Undo[]): Promise<Result> => {
  const done = await Promise.all(steps.map((step) => step()));
  return done.find((r) => !r.ok && r.error.code !== 'not-found') ?? { ok: true };
};

export const saveStaples = async (
  chosen: ReadonlySet<string>,
  byId: ReadonlyMap<string, IngredientRecord>,
): Promise<Result<{ undo: Undo }>> => {
  const steps: Undo[] = [];
  const before = new Set([...stapleIds(listStock()), ...listGoneStaples().map((g) => g.id)]);
  for (const id of before) {
    if (chosen.has(id)) continue;
    const ref = { kind: 'ingredient' as const, id };
    const items = stockOf(ref);
    if (items.every(isBareStaple)) {
      const done = await untick(ref);
      if (!done.ok) return done;
      steps.push(() => restoreStock(done.removed));
      continue;
    }
    // Something was entered for it (an amount, a date): it stays, only "always there" goes.
    for (const item of items.filter((i) => i.always === true)) {
      const plain = { ...item };
      delete plain.always;
      const done = await saveStockItem(plain);
      if (!done.ok) return done;
      steps.push(() => saveStockItem(item, done.spaceId));
    }
  }
  for (const id of chosen) {
    if (before.has(id)) continue;
    const ref = { kind: 'ingredient' as const, id };
    const entry = byId.get(id);
    if (entry !== undefined && stockOf(ref).length === 0) {
      const adopted = await adoptEntry(entry, byId);
      if (!adopted.ok) return adopted;
    }
    const [there] = stockOf(ref);
    if (there !== undefined) {
      const done = await saveStockItem({ ...there, always: true });
      if (!done.ok) return done;
      steps.push(() => saveStockItem(there, done.spaceId));
    } else {
      const done = await tick(ref, true);
      if (!done.ok) return done;
      steps.push(() => untick(ref, done.spaceId));
    }
  }
  return { ok: true, undo: () => undoAll(steps) };
};

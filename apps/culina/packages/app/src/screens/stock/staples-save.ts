// "Save staples": writes the difference between the staples set up and the ones ticked, in one change
// of the stock with one Undo (`writeStaples`), which goes to the space the save went to: the used one
// may be another by then, chosen in this tab or in another (issue 242). What the notebook does not
// have yet is copied into it first, as the stock shows only what the notebook can name; the save goes
// to the space the difference was worked out for, also when another is chosen during the copying.
import { adoptEntry } from '../../catalogue/adopt';
import { listGoneStaples, listStock, stockOf, stockSpaces, writeStaples } from '../../notebook';
import type { IngredientRecord } from '../../records';
import { stapleIds } from '../../stock/staples';
import type { Result } from '../../store/types';

export const saveStaples = async (
  chosen: ReadonlySet<string>,
  byId: ReadonlyMap<string, IngredientRecord>,
): Promise<Result<{ undo: () => Promise<Result> }>> => {
  const before = new Set([...stapleIds(listStock()), ...listGoneStaples().map((g) => g.id)]);
  const spaceId = stockSpaces().used?.id;
  const added = [...chosen].filter((id) => !before.has(id));
  const unknown = added.filter((id) => stockOf({ kind: 'ingredient', id }).length === 0);
  for (const id of unknown) {
    const entry = byId.get(id);
    if (entry === undefined) continue;
    const adopted = await adoptEntry(entry, byId);
    if (!adopted.ok) return adopted;
  }
  return writeStaples(
    added,
    [...before].filter((id) => !chosen.has(id)),
    spaceId,
  );
};

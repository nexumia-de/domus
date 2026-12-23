// A verdict given on a dish's page says that the dish was cooked: it keeps the verdict and today as
// the day (docs/behaviour.md#verdict-after-cooking), and gives one Undo for what it wrote. Both or
// neither: when the store refuses the verdict, the day goes back to what it was; when it refuses to
// take the day back in an Undo, the verdict given stays too.
import { cookedId, verdictId, type FavouriteOrigin, type Verdict } from '@culina/engine';
import { fail, type Result } from '../store/types';
import { clearCooked, dishKey, markCooked, restoreCooked } from './cooked';
import { state } from './state';
import { clearVerdict, giveVerdict, restoreVerdict } from './verdicts';

/** What a verdict of today wrote: whether the day is new, and the way back. */
export interface VerdictToday {
  /** False when the dish was marked for today already: the day was not written again. */
  marked: boolean;
  /**
   * Takes back the verdict and, when it was written with it, the day: both as they were before, or,
   * with the store's reason, neither.
   */
  undo: () => Promise<Result>;
}

/**
 * @param origin - `own` or `shipped`.
 * @param id - The id of the dish; for an own dish any of its versions stands for the dish.
 * @returns What was written, or why the store refused; then neither the verdict nor the day changed.
 */
export const giveVerdictToday = async (
  origin: FavouriteOrigin,
  id: string,
  verdict: Verdict,
  note?: string,
): Promise<Result<VerdictToday>> => {
  const dish = dishKey(origin, id);
  if (dish === undefined) return fail({ code: 'not-found' });
  const dayBefore = state.cooked.find((c) => c.id === cookedId(origin, dish));
  const verdictBefore = state.verdicts.find((v) => v.id === verdictId(origin, dish));
  const day = await markCooked(origin, id);
  if (!day.ok) return day;
  const marked = dayBefore?.date !== day.date;
  const dayBack = (): Promise<Result> =>
    !marked
      ? Promise.resolve({ ok: true })
      : dayBefore === undefined
        ? clearCooked(origin, id)
        : restoreCooked(dayBefore);
  const given = await giveVerdict(origin, id, verdict, note);
  if (!given.ok) {
    await dayBack();
    return given;
  }
  const verdictGiven = state.verdicts.find((v) => v.id === verdictId(origin, dish));
  return {
    ok: true,
    marked,
    undo: async () => {
      const back =
        verdictBefore === undefined
          ? await clearVerdict(origin, id)
          : await restoreVerdict(verdictBefore);
      if (!back.ok) return back;
      const day = await dayBack();
      if (!day.ok && verdictGiven !== undefined) await restoreVerdict(verdictGiven);
      return day;
    },
  };
};

// The verdict after cooking (docs/data-model.md, Verdict): one record per dish, own (by family) or
// shipped (by id), the latest verdict and note only. Written through the store and then shown in the
// cache; like the day a dish was cooked it does not tell the whole screen. The cache array is
// replaced, never changed.
import {
  verdictId,
  verdictOf as verdictIn,
  verdictRecord,
  type FavouriteOrigin,
  type Verdict,
  type VerdictRecord,
} from '@culina/engine';
import { fail, type Result } from '../store/types';
import { dishKey } from './cooked';
import { state } from './state';

type Listener = (origin: FavouriteOrigin, dish: string) => void;
const listeners = new Set<Listener>();

/** Called whenever a dish's verdict is given, replaced, removed or brought back. */
export const onVerdictChange = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const told = (origin: FavouriteOrigin, dish: string): void => {
  for (const listener of listeners) listener(origin, dish);
};

/**
 * The verdict on a dish (an own dish by any of its version ids, a shipped one by its id), or
 * undefined when none was given. Today's ideas read this: a "Not for me" dish is not offered, a
 * "Good" one counts as proven.
 */
export const verdictOf = (
  origin: FavouriteOrigin,
  id: string,
): { verdict: Verdict; note?: string } | undefined => {
  const dish = dishKey(origin, id);
  return dish === undefined ? undefined : verdictIn(state.verdicts, origin, dish);
};

/**
 * Keeps the verdict: a new one replaces the old one, note included. An own dish that another tab
 * deleted meanwhile (its first version is no longer live in the store) gets none: `not-found`.
 */
export const giveVerdict = async (
  origin: FavouriteOrigin,
  id: string,
  verdict: Verdict,
  note?: string,
): Promise<Result> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const dish = dishKey(origin, id);
  if (dish === undefined) return fail({ code: 'not-found' });
  if (origin === 'own') {
    const live = await state.store.get('dishes', dish);
    if (!live.ok) return live;
  }
  const record = verdictRecord(origin, dish, verdict, note);
  const kept = state.verdicts.find((v) => v.id === record.id);
  if (kept !== undefined && kept.verdict === verdict && kept.note === record.note)
    return { ok: true };
  const written = await state.store.put('verdicts', record);
  if (!written.ok) return written;
  state.verdicts = [...state.verdicts.filter((v) => v.id !== record.id), record];
  told(origin, dish);
  return { ok: true };
};

/** Removes the verdict (a tombstone). Nothing given is no error. */
export const clearVerdict = async (origin: FavouriteOrigin, id: string): Promise<Result> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const dish = dishKey(origin, id);
  if (dish === undefined) return fail({ code: 'not-found' });
  const done = await removeVerdictOf(origin, dish);
  if (!done.ok) return done;
  told(origin, dish);
  return { ok: true };
};

/**
 * Removes the record of a dish, for a delete of an own dish; the result carries it for Undo, or
 * nothing when the dish had none.
 */
export const removeVerdictOf = async (
  origin: FavouriteOrigin,
  dish: string,
): Promise<Result<{ removed: VerdictRecord | undefined }>> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const id = verdictId(origin, dish);
  const kept = state.verdicts.find((v) => v.id === id);
  if (kept === undefined) return { ok: true, removed: undefined };
  const done = await state.store.remove('verdicts', id);
  if (!done.ok && done.error.code !== 'not-found') return done;
  state.verdicts = state.verdicts.filter((v) => v.id !== id);
  return { ok: true, removed: kept };
};

/** Undo of `removeVerdictOf`: writes the record again. */
export const restoreVerdict = async (record: VerdictRecord): Promise<Result> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const written = await state.store.put('verdicts', record);
  if (!written.ok) return written;
  state.verdicts = [...state.verdicts.filter((v) => v.id !== record.id), record];
  told(record.origin, record.dish);
  return { ok: true };
};

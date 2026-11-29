// The day a dish was cooked (docs/data-model.md, Date a dish was cooked): one record per dish, own (by
// family) or shipped (by id), written through the store and then shown in the cache. It does not
// tell the whole screen (no `emit`, which would draw it anew and move the focus): the screen that
// writes redraws its own part, and a list on screen beside it hears of the dish through
// `onCookedChange`. The day is the device's calendar day at the app clock's instant (`localToday`),
// injected in tests.
import {
  cookedDishes as cookedDishesOf,
  cookedId,
  cookedRecord,
  type CookedRecord,
  type FavouriteOrigin,
} from '@culina/engine';
import { fail, type Result } from '../store/types';
import { localToday, state } from './state';
import { versionRecord } from './versions';

/** The family of an own dish from any of its version ids; undefined for an id that is no dish. */
const familyOf = (dishId: string): string | undefined =>
  versionRecord('dishes', dishId)?.version.family;

/** The id a record of the dish has: the family of an own dish, the id of a shipped one. */
export const dishKey = (origin: FavouriteOrigin, id: string): string | undefined =>
  origin === 'own' ? familyOf(id) : id;

type Listener = (origin: FavouriteOrigin, dish: string) => void;
const listeners = new Set<Listener>();

/**
 * Called with the origin and the dish (the family of an own dish) whenever its day is kept,
 * cleared or brought back. Returns the way to stop listening.
 */
export const onCookedChange = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const told = (origin: FavouriteOrigin, dish: string): void => {
  for (const listener of listeners) listener(origin, dish);
};

/**
 * Which dishes have a day, and which: per origin the id of the dish (the family of an own dish) to
 * `YYYY-MM-DD`. Own dishes only while they are live. Today's ideas and the lists read this.
 */
export const cookedDishes = (): { own: Map<string, string>; shipped: Map<string, string> } => {
  const days = cookedDishesOf(state.cooked);
  const live = new Set(state.dishes.map((d) => d.version.family));
  return {
    own: new Map([...days.own].filter(([family]) => live.has(family))),
    shipped: days.shipped,
  };
};

/** The day each own dish family was last cooked, `YYYY-MM-DD`; only families with a live dish. */
export const cookedByFamily = (): Map<string, string> => cookedDishes().own;

/** The day the dish (an own dish by any of its versions) was last cooked; undefined when none. */
export const cookedOn = (origin: FavouriteOrigin, id: string): string | undefined => {
  const dish = dishKey(origin, id);
  return dish === undefined ? undefined : cookedDishes()[origin].get(dish);
};

/**
 * Keeps today as the day the dish was cooked: the end of cooking step by step and "Cooked today".
 * Any version id stands for the family of an own dish. A day kept before is replaced, not added to;
 * when today is already kept nothing is written. An own dish that another tab deleted meanwhile
 * (its first version is no longer live in the store) gets no day: `not-found`.
 */
export const markCooked = async (
  origin: FavouriteOrigin,
  id: string,
): Promise<Result<{ date: string }>> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const dish = dishKey(origin, id);
  if (dish === undefined) return fail({ code: 'not-found' });
  const date = localToday();
  if (cookedDishes()[origin].get(dish) === date) return { ok: true, date };
  if (origin === 'own') {
    const live = await state.store.get('dishes', dish);
    if (!live.ok) return live;
  }
  const record = cookedRecord(origin, dish, date);
  const written = await state.store.put('cooked', record);
  if (!written.ok) return written;
  state.cooked = [...state.cooked.filter((c) => c.id !== record.id), record];
  told(origin, dish);
  return { ok: true, date };
};

/** Forgets the day: the record is removed (a tombstone). Nothing kept is no error. */
export const clearCooked = async (origin: FavouriteOrigin, id: string): Promise<Result> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const dish = dishKey(origin, id);
  if (dish === undefined) return fail({ code: 'not-found' });
  const done = await removeCookedOf(origin, dish);
  if (!done.ok) return done;
  told(origin, dish);
  return { ok: true };
};

/**
 * Removes the record of a dish, for a delete of the dish; the result carries it for Undo, or
 * nothing when the dish had none.
 */
export const removeCookedOf = async (
  origin: FavouriteOrigin,
  dish: string,
): Promise<Result<{ removed: CookedRecord | undefined }>> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const id = cookedId(origin, dish);
  const kept = state.cooked.find((c) => c.id === id);
  if (kept === undefined) return { ok: true, removed: undefined };
  const done = await state.store.remove('cooked', id);
  if (!done.ok && done.error.code !== 'not-found') return done;
  state.cooked = state.cooked.filter((c) => c.id !== id);
  return { ok: true, removed: kept };
};

/** Undo of `removeCookedOf`: writes the record again. */
export const restoreCooked = async (record: CookedRecord): Promise<Result> => {
  if (state.store === undefined) return fail({ code: 'unavailable' });
  const written = await state.store.put('cooked', record);
  if (!written.ok) return written;
  state.cooked = [...state.cooked.filter((c) => c.id !== record.id), record];
  told(record.origin, record.dish);
  return { ok: true };
};

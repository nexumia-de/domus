// The household's preferred versions and the tasting notes the screens draw from: read from the
// space Mixtura rates in, kept in memory, read again after a sync or a write (docs/tasting.md).
// The mark is shared and needs no person; a note has an author, who is the person this device is
// (in a space on this device only, "Me" is made with the first note, as with a rating).
import {
  devicePerson,
  ensureDevicePerson,
  localChange,
  readPersons,
  type Store as SharedStore,
} from '@nexumia-de/hospes';
import { type AppState } from '../app-state';
import { type AppData } from '../data';
import { spaceFor } from '../ratings/state';
import { type Store } from '../state';
import { strings } from '../strings';
import { nowInstant } from '../today';
import {
  PREFERRED_COLLECTION,
  TASTING_COLLECTION,
  cleanTasting,
  preferredOf,
  tastingKey,
  tastingOf,
  type TastingNote,
} from './source';

export type TastingState =
  | { kind: 'loading' }
  /** The shared database could not be read: no mark, no notes, the drink opens with the newest. */
  | { kind: 'failed' }
  | {
      kind: 'ready';
      spaceId: string;
      deviceOnly: boolean;
      /** Who this device is; undefined in a shared space until it is chosen in the Household app. */
      personId: string | undefined;
      names: ReadonlyMap<string, string>;
      /** Lineage id to the spec id of its preferred version. */
      preferred: ReadonlyMap<string, string>;
      notes: ReadonlyMap<string, readonly TastingNote[]>;
    };

export interface TastingContext {
  state: AppState;
  store: Store<AppState>;
  data: AppData;
}

let epoch = 0;
let cache: { epoch: number; state: TastingState } | undefined;

const bump = (app: Store<AppState>): void => app.set({ stockRev: app.get().stockRev + 1 });

/** Reads again on the next draw: a sync brought records, or a person was chosen. */
export function invalidateTasting(app: Store<AppState>): void {
  epoch += 1;
  bump(app);
}

async function load(shared: SharedStore): Promise<TastingState> {
  const space = await spaceFor(shared);
  const [preferred, notes, me, persons] = await Promise.all([
    shared.readCollection(space.id, PREFERRED_COLLECTION),
    shared.readCollection(space.id, TASTING_COLLECTION),
    devicePerson(shared, space.id),
    readPersons(shared, space.id),
  ]);
  return {
    kind: 'ready',
    spaceId: space.id,
    deviceOnly: space.deviceOnly,
    personId: me?.id,
    names: new Map(persons.map((p) => [p.id, p.name])),
    preferred: preferredOf(preferred.records),
    notes: tastingOf(notes.records),
  };
}

export function tastingState({ state, store, data }: TastingContext): TastingState {
  if (state.storage.kind === 'opening') return { kind: 'loading' };
  if (cache?.epoch === epoch) return cache.state;
  // A read after a write keeps showing what was read before, so the screen does not blink.
  const entry = {
    epoch,
    state: cache?.state.kind === 'ready' ? cache.state : ({ kind: 'loading' } as TastingState),
  };
  cache = entry;
  load(data.shared).then(
    (loaded) => {
      entry.state = loaded;
      if (cache === entry) bump(store);
    },
    () => {
      entry.state = { kind: 'failed' };
      if (cache === entry) bump(store);
    },
  );
  return entry.state;
}

/** Whether this device may write a note: a space on this device only, or a person is chosen. */
export const canWriteNote = (state: TastingState): boolean =>
  state.kind === 'ready' && (state.deviceOnly || state.personId !== undefined);

/** The spec id of the drink's preferred version; undefined while loading or when none is marked. */
export const preferredSpecId = (state: TastingState, lineageId: string): string | undefined =>
  state.kind === 'ready' ? state.preferred.get(lineageId) : undefined;

export interface TastingLine {
  author: string;
  text: string;
  at: string;
  mine: boolean;
}

/** The notes of a version, with the author's name; a person that is gone shows as "Someone". */
export function notesOf(state: TastingState, specId: string): TastingLine[] {
  if (state.kind !== 'ready') return [];
  return (state.notes.get(specId) ?? []).map((note) => ({
    author: state.names.get(note.personId) ?? strings.tasting.someone,
    text: note.text,
    at: note.at,
    mine: note.personId === state.personId,
  }));
}

/**
 * Marks a version as the household's preferred one, or clears the mark (undefined). One mark per
 * drink, shared: the last write wins.
 */
export async function setPreferred(
  { store, data }: TastingContext,
  lineageId: string,
  specId: string | undefined,
  now: () => string = nowInstant,
): Promise<void> {
  const space = await spaceFor(data.shared);
  await localChange(data.shared, space.id, PREFERRED_COLLECTION, now, () =>
    specId === undefined
      ? { remove: [lineageId] }
      : { put: [{ key: lineageId, value: { specId } }] },
  );
  invalidateTasting(store);
  data.sync.changed(space.id);
}

/**
 * Moves the mark of a drink from one version to another, when `from` still is the marked one: a
 * restored version takes the mark of the version it copies. Nothing else changes.
 */
export async function movePreferred(
  { store, data }: TastingContext,
  lineageId: string,
  from: string,
  to: string,
  now: () => string = nowInstant,
): Promise<void> {
  const space = await spaceFor(data.shared);
  await localChange(data.shared, space.id, PREFERRED_COLLECTION, now, (records) =>
    preferredOf(records).get(lineageId) === from
      ? { put: [{ key: lineageId, value: { specId: to } }] }
      : {},
  );
  invalidateTasting(store);
  data.sync.changed(space.id);
}

/**
 * Sets this person's note on a version, or clears it (empty text). In a shared space without a
 * chosen person nothing is written.
 * @returns Whether it was written.
 */
export async function writeNote(
  { store, data }: TastingContext,
  specId: string,
  text: string,
  now: () => string = nowInstant,
): Promise<boolean> {
  const shared = data.shared;
  const space = await spaceFor(shared);
  const person = space.deviceOnly
    ? await ensureDevicePerson(space.id, strings.ratings.me, { store: shared, now })
    : await devicePerson(shared, space.id);
  if (!person) return false;
  const key = tastingKey(person.id, specId);
  const clean = cleanTasting(text);
  await localChange(shared, space.id, TASTING_COLLECTION, now, () =>
    clean === undefined ? { remove: [key] } : { put: [{ key, value: { text: clean } }] },
  );
  invalidateTasting(store);
  data.sync.changed(space.id);
  return true;
}

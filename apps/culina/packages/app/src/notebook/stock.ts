// What is there: the items of the shared collection `stock` of the used space, as Culina shows
// them, and the writes of ticking, unticking, editing, adding a batch and removing. Every write is
// worked out from the records as stored at that moment (src/shared-stock/edits.ts), so fields and
// items of another app or device survive. A record is shown when its key is an ingredient of the
// notebook, else the family of a component; any other record is left untouched.
import type { ComponentRef } from '@culina/engine';
import {
  addEdit,
  removeEdit,
  restoreEdit,
  saveEdit,
  tickEdit,
  untickEdit,
  type Decision,
  type StockUndo as RecordUndo,
  type SyncRecord,
} from '../shared-stock/edits';
import type { GoneListing } from '../shared-list/gone';
import { itemsFromRecords } from '../shared-stock/items';
import { markGoneIn } from '../shared-stock/mark-gone';
import { restoreStaplesEdit, staplesEdit } from '../shared-stock/staples-edit';
import { outStaples } from '../stock/gone-staples';
import type { Detail } from '../shared-stock/value';
import { fail, type Result } from '../store/types';
import type { StockRecord } from '../records';
import { appLang } from '../shared/locale';
import { displayName } from '../shared/names';
import { getIngredient } from './read';
import { state } from './state';
import { headOfFamily, versionRecord } from './versions';

/** What Undo needs: the record as it was, and the space it was changed in. */
export interface StockUndo extends RecordUndo {
  spaceId: string;
}

/** The key of a thing in the collection: an ingredient's id, a component's family id. */
export const stockKeyOf = (ref: ComponentRef): string =>
  ref.kind === 'ingredient'
    ? ref.id
    : (versionRecord('components', ref.id)?.version.family ?? ref.id);

/** What a key stands for here: an ingredient, else a component family; undefined: not shown. */
export const resolveStockKey = (key: string): ComponentRef | undefined => {
  if (getIngredient(key) !== undefined) return { kind: 'ingredient', id: key };
  const head = headOfFamily('components', key);
  return head !== undefined && head.version.family === key
    ? { kind: 'component', id: key }
    : undefined;
};

const itemsOfRecords = (records: readonly SyncRecord[]): StockRecord[] =>
  itemsFromRecords(records, resolveStockKey);

/** How many records Culina shows (live, present, known); what the choice of space weighs. */
export const shownCount = (records: readonly SyncRecord[]): number =>
  new Set(itemsOfRecords(records).map((item) => stockKeyOf(item.ref))).size;

// The items are worked out again only when the records or the notebook changed.
let memo: { records: unknown; ingredients: unknown; components: unknown; items: StockRecord[] } = {
  records: undefined,
  ingredients: undefined,
  components: undefined,
  items: [],
};

/** Every item of the used space, in record order (the screens sort). */
export const listStock = (): readonly StockRecord[] => {
  const records = state.stockSpace?.state().records ?? [];
  if (
    memo.records !== records ||
    memo.ingredients !== state.ingredients ||
    memo.components !== state.components
  ) {
    memo = {
      records,
      ingredients: state.ingredients,
      components: state.components,
      items: itemsOfRecords(records),
    };
  }
  return memo.items;
};

export const getStockItem = (id: string): StockRecord | undefined =>
  listStock().find((s) => s.id === id);

/** The items of one ingredient or component (more than one when batches are kept apart). */
export const stockOf = (ref: ComponentRef): StockRecord[] => {
  const key = stockKeyOf(ref);
  return listStock().filter((s) => stockKeyOf(s.ref) === key);
};

const ingredientNameOrUndefined = (id: string): string | undefined => {
  const record = getIngredient(id);
  return record === undefined ? undefined : displayName(record, appLang);
};

/** The name an item is shown by; undefined when the ingredient or component is no longer there. */
export const stockName = (item: { ref: ComponentRef }): string | undefined =>
  item.ref.kind === 'ingredient'
    ? ingredientNameOrUndefined(item.ref.id)
    : headOfFamily('components', item.ref.id)?.name;

/** What a write that an Undo can take back gives: the space it went to. */
type Written = Result<{ spaceId: string }>;

/** A change the space did not make, as the screens read it: a gone item is `not-found`. */
const refused = (done: { ok: false; why: 'unavailable' | 'gone' }) =>
  fail({ code: done.why === 'gone' ? 'not-found' : 'unavailable' });

/**
 * Runs a decision on the used space, or on the one named (an Undo, issues 241 and 242: the used one
 * may be another by then); a gone item is `not-found`.
 */
const change = async <T>(
  decide: (records: readonly SyncRecord[]) => Decision<T>,
  spaceId?: string,
): Promise<Result<{ outcome: T; spaceId: string }>> => {
  const space = state.stockSpace;
  if (space === undefined) return fail({ code: 'unavailable' });
  const done = await space.change(decide, spaceId === undefined ? {} : { spaceId });
  return done.ok ? { ok: true, outcome: done.outcome, spaceId: done.spaceId } : refused(done);
};

const detailOfItem = (item: StockRecord): Detail => {
  const detail: Partial<StockRecord> = { ...item };
  delete detail.id;
  delete detail.ref;
  return detail;
};

const written = (done: Written): Written => (done.ok ? { ok: true, spaceId: done.spaceId } : done);

/**
 * Ticks: says that this is there, with nothing else. If it already is, nothing is written and `undo`
 * is undefined: there is nothing to take back (issue 250; the record, with the detail another
 * device entered, is not this tick's). Otherwise `undo` is what `restoreStock` needs.
 */
export const tick = async (
  ref: ComponentRef,
  always = false,
): Promise<Result<{ undo: StockUndo | undefined }>> => {
  const done = await change((records) => tickEdit(records, stockKeyOf(ref), always));
  if (!done.ok) return done;
  return { ok: true, undo: done.outcome && { ...done.outcome, spaceId: done.spaceId } };
};

/** A change that can be undone: what its Undo needs. */
const undoable = (done: Result<{ outcome: RecordUndo; spaceId: string }>) =>
  done.ok ? { ok: true as const, removed: { ...done.outcome, spaceId: done.spaceId } } : done;

/** Unticks: `present: false` for the thing; the result carries what Undo needs. */
export const untick = async (ref: ComponentRef): Promise<Result<{ removed: StockUndo }>> => {
  return undoable(await change((records) => untickEdit(records, stockKeyOf(ref))));
};

/** Removes one item; the last one of a thing unticks it. */
export const removeStockItem = async (id: string): Promise<Result<{ removed: StockUndo }>> => {
  return undoable(await change((records) => removeEdit(records, id)));
};

/**
 * Undo of a tick, an untick or a removal, in the space it was made in: Culina's fields as they were,
 * other fields as they are.
 */
export const restoreStock = async (undo: StockUndo): Promise<Result> => {
  const done = await change((records) => restoreEdit(records, undo), undo.spaceId);
  return done.ok ? { ok: true } : done;
};

/**
 * Stores the detail of an item the caller built from the shown one. Its Undo stores the former
 * item in the space it gives.
 */
export const saveStockItem = async (item: StockRecord, spaceId?: string): Promise<Written> =>
  written(await change((records) => saveEdit(records, item.id, detailOfItem(item)), spaceId));

/** Adds an item (a new batch of a made component); gives the id it is shown by. */
export const addStockItem = async (
  ref: ComponentRef,
  detail: Detail,
): Promise<Result<{ id: string }>> => {
  const done = await change((records) => addEdit(records, stockKeyOf(ref), detail));
  return done.ok ? { ok: true, id: done.outcome } : done;
};

/** A staple that is out: the ingredient, and whether the shopping list holds an open entry for it. */
export interface GoneStaple {
  id: string;
  ref: ComponentRef;
  onList: boolean;
}

/** The staples that are out in the used space, the ones the notebook knows; not in `listStock`. */
export const listGoneStaples = (): GoneStaple[] => {
  const now = state.stockSpace?.state();
  return outStaples(now?.records ?? [], now?.list ?? []).flatMap(({ key, onList }) => {
    const ref = resolveStockKey(key);
    return ref?.kind === 'ingredient' ? [{ id: key, ref, onList }] : [];
  });
};

/**
 * "It's gone": the staple goes on the shopping list and out of the stock, still a staple
 * (`markGoneIn`: the order of the two writes, one space, one Undo).
 * The list's rules come in as `listing`, from the module main.js loads on demand.
 */
export const markGone = async (
  ref: ComponentRef,
  listing: GoneListing,
): Promise<Result<{ undo: () => Promise<Result> }>> => {
  const space = state.stockSpace;
  const name = stockName({ ref });
  if (space === undefined || ref.kind !== 'ingredient' || name === undefined) {
    return fail({ code: 'unavailable' });
  }
  if (!stockOf(ref).some((item) => item.always === true)) return fail({ code: 'not-found' });
  const done = await markGoneIn(
    space,
    listing,
    { name, ingredientId: ref.id },
    { now: () => state.now(), newId: () => state.newId() },
  );
  if (!done.ok) return refused(done);
  return {
    ok: true,
    undo: async () => {
      const back = await done.undo();
      return back.ok ? { ok: true } : refused(back);
    },
  };
};

/**
 * "Save staples": every ingredient of `chosen` is a staple and every one of `dropped` is none, in
 * one change (`staplesEdit`) of the space named, which they were worked out for. `undo` takes the
 * whole save back there.
 */
export const writeStaples = async (
  chosen: Iterable<string>,
  dropped: Iterable<string>,
  spaceId: string | undefined,
): Promise<Result<{ undo: () => Promise<Result> }>> => {
  const done = await change((records) => staplesEdit(records, chosen, dropped), spaceId);
  if (!done.ok) return done;
  return {
    ok: true,
    undo: async () => {
      const back = await change(
        (records) => restoreStaplesEdit(records, done.outcome),
        done.spaceId,
      );
      return back.ok ? { ok: true } : back;
    },
  };
};

/** "It's there again", by hand: a staple that is out is there; the result carries what Undo needs. */
export const bringStapleBack = async (
  ref: ComponentRef,
): Promise<Result<{ removed: StockUndo }>> => {
  const done = await tick(ref, true);
  if (!done.ok) return done;
  return done.undo === undefined ? fail({ code: 'not-found' }) : { ok: true, removed: done.undo };
};

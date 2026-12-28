// "Save staples" as one edit of the shared collection `stock`, for both shells (the web app's
// screens/stock/staples-save.ts, the native app's session): what is ticked is there and always
// there, what was unticked stops being a staple. Worked out from the records as stored at that
// moment and written in one atomic change, so a save is whole or not at all and in one space. Pure.
import type { LocalEdit } from '@nexumia-de/hospes';
import { isBareStapleDetail } from '../stock/staples';
import { liveValue, restoreEdit, type Decision, type StockUndo, type SyncRecord } from './edits';
import { detailsOf, outStapleOf, valueWith, type Detail, type Value } from './value';

/** The value of a thing that becomes a staple; undefined when it is one already, there or out. */
const asStaple = (before: unknown): Value | undefined => {
  if (outStapleOf(before) !== undefined) return undefined;
  const [first, ...rest] = detailsOf(before);
  if (first === undefined) return valueWith(before, [{ detail: { always: true } }]);
  if ([first, ...rest].some((detail) => detail.always === true)) return undefined;
  return valueWith(
    before,
    [{ ...first, always: true }, ...rest].map((detail, from) => ({ detail, from })),
  );
};

const withoutAlways = (detail: Detail): Detail => {
  const plain = { ...detail };
  delete plain.always;
  return plain;
};

/**
 * The value of a staple that stops being one: not there, or, where something was entered for it (an
 * amount, a date), there without "always there". Undefined when it is no staple.
 */
const asNoStaple = (before: unknown): Value | undefined => {
  if (outStapleOf(before) !== undefined) return valueWith(before, []);
  const details = detailsOf(before);
  if (!details.some((detail) => detail.always === true)) return undefined;
  if (details.every(isBareStapleDetail)) return valueWith(before, []);
  return valueWith(
    before,
    details.map((detail, from) => ({ detail: withoutAlways(detail), from })),
  );
};

/**
 * Makes every key of `chosen` a staple and every key of `dropped` none; any other record stays, so
 * a staple another device set up meanwhile, which the cook never saw, is kept. The outcome is what
 * Undo needs: the records changed, as they were.
 */
export const staplesEdit = (
  records: readonly SyncRecord[],
  chosen: Iterable<string>,
  dropped: Iterable<string>,
): Decision<StockUndo[]> => {
  const put: { key: string; value: Value }[] = [];
  const outcome: StockUndo[] = [];
  const write = (key: string, decide: (before: unknown) => Value | undefined): void => {
    const before = liveValue(records, key);
    const value = decide(before);
    if (value === undefined) return;
    put.push({ key, value });
    outcome.push({ key, before });
  };
  for (const key of new Set(dropped)) write(key, asNoStaple);
  for (const key of new Set(chosen)) write(key, asStaple);
  const edit: LocalEdit = put.length === 0 ? {} : { put };
  return { edit, outcome };
};

/** Undo of a whole save: every record as `restoreEdit` puts it back, in one change. */
export const restoreStaplesEdit = (
  records: readonly SyncRecord[],
  undos: readonly StockUndo[],
): Decision<true> => {
  const put = undos.flatMap((undo) => restoreEdit(records, undo).edit.put ?? []);
  return { edit: put.length === 0 ? {} : { put }, outcome: true };
};

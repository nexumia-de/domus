// Handing several things to the list from another app, and taking them back (docs/rules.md,
// "Handing over and Undo"). Culina does it with what a dish lacks, Mixtura with a bottle to buy
// next and what a drink lacks. Two rules on top of `planAdds`: a line whose open entry already
// names this recipe is not handed again, and Undo works from the stored values, so an entry
// ticked or edited since is left as it is. Pure: the apps run both decisions inside one atomic
// change of the collection (the host package's `localChange`).
import { sameThing } from './category';
import { entryName, planAdds, type AddInput, type PlanDeps, type Put } from './plan-add';
import { entriesOf, storedValue, type StoredRecord } from './record';
import type { Origin } from './types';

/**
 * What happened to one line: a new entry, joined to an open one, already there for this recipe,
 * or nothing because its name is empty.
 */
export type HandOverOutcome = 'added' | 'joined' | 'already' | 'empty';

/** One line of a hand-over as the screen reads it. */
export interface HandOverLine {
  name: string;
  outcome: HandOverOutcome;
  /** The entry the line is on the list as; absent for `empty`. */
  id?: string;
  /**
   * For `already`: the amount on the list now and the amount this hand-over asked for, so that
   * the screen can say when they differ (a dish handed again at other portions).
   */
  listed?: string;
  asked?: string;
  /**
   * For `already`: the amount this recipe asked for when it was put on the entry, which other
   * recipes may share (`listed` is then "200 g + 300 g"). Absent when it asked for none and on
   * entries written before 2026-12-24. The entry may have been edited since: `listed` is what
   * is on the list.
   */
  handed?: string;
}

/** One record the hand-over wrote: its value before (undefined: none) and the value written. */
export interface ListWrite {
  key: string;
  before: unknown;
  after: unknown;
}

/** The records to put and the keys to remove, as the host package's `localChange` takes them. */
export interface ListEdit {
  put?: Put[];
  remove?: string[];
}

/** What Undo did, by the keys of the entries the hand-over wrote. */
export interface UndoOutcome {
  /** Taken back: removed from the list, or put back as it was (`restored`). */
  undone: string[];
  /** Left: ticked, edited or removed since (`gone`: no longer on the list at all). */
  kept: string[];
  /** Of `undone`: entries that were there before the hand-over and are again as they were. */
  restored: string[];
  /** Of `kept`: entries no longer on the list (removed in the shopping list since). */
  gone: string[];
  /** Of `kept`: entries ticked as bought since. */
  bought: string[];
}

/** Whether two stored values are the same, whatever the order of their fields. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((x, i) => sameValue(x, b[i]));
  const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  return (
    ka.length === kb.length &&
    ka.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  );
}

const recipes = (origins: readonly Origin[] | undefined) =>
  (origins ?? []).flatMap((o) => (o.kind === 'recipe' ? [o] : []));

/**
 * Whether a stored origin is the dish an input names: by the dish key where both carry one (the
 * same dish in any language, and two dishes of one title apart), else by the title.
 */
const sameDish = (stored: Origin, asked: Extract<Origin, { kind: 'recipe' }>): boolean => {
  if (stored.kind !== 'recipe' || stored.app !== asked.app) return false;
  const a = typeof stored.dish === 'string' ? stored.dish : undefined;
  const b = typeof asked.dish === 'string' ? asked.dish : undefined;
  return a !== undefined && b !== undefined ? a === b : stored.title === asked.title;
};

/** The input with its amount in its recipe origins, so that a shared entry says whose is whose. */
const withAmount = (input: AddInput): AddInput => {
  const amount = input.amount?.trim() ?? '';
  if (amount === '' || input.origins === undefined) return input;
  return {
    ...input,
    origins: input.origins.map((o) => (o.kind === 'recipe' ? { ...o, amount } : o)),
  };
};

/** The amount stored in the origin of the recipe asked for; undefined when there is none. */
const handedAmount = (
  origins: readonly Origin[],
  asked: readonly Extract<Origin, { kind: 'recipe' }>[],
): string | undefined => {
  const mine = recipes(origins).find((o) => asked.some((a) => sameDish(o, a)));
  // Any app may have written the record: only a text is an amount.
  const amount: unknown = mine?.amount;
  return typeof amount === 'string' && amount !== '' ? amount : undefined;
};

/**
 * The change of a hand-over, decided from the records as stored now. A line whose open entry is
 * the same thing and already carries this line's recipe origin is `already` and not written, so
 * handing a dish twice changes nothing.
 */
export const handOverEdit = (
  records: readonly StoredRecord[],
  inputs: readonly AddInput[],
  deps: PlanDeps,
): { edit: ListEdit; outcome: { lines: HandOverLine[]; writes: ListWrite[] } } => {
  const open = entriesOf(records).filter((e) => e.bought === undefined);
  const lines: HandOverLine[] = [];
  const toPlan: AddInput[] = [];
  const planned: number[] = [];
  inputs.forEach((input, i) => {
    if (entryName(input.name) === '') {
      lines.push({ name: input.name, outcome: 'empty' });
      return;
    }
    const asked = recipes(input.origins);
    const there = open.find(
      (e) =>
        sameThing(e, input) &&
        asked.length > 0 &&
        asked.every((a) => e.origins.some((o) => sameDish(o, a))),
    );
    if (there === undefined) {
      lines.push({ name: input.name, outcome: 'added' });
      toPlan.push(withAmount(input));
      planned.push(i);
      return;
    }
    const handed = handedAmount(there.origins, asked);
    lines.push({
      name: input.name,
      outcome: 'already',
      id: there.id,
      ...(there.amount === undefined ? {} : { listed: there.amount }),
      ...(input.amount === undefined ? {} : { asked: input.amount.trim() }),
      ...(handed === undefined ? {} : { handed }),
    });
  });
  const { put, plans } = planAdds(records, toPlan, deps);
  plans.forEach((plan, j) => {
    const at = planned[j] as number;
    const line = lines[at];
    if (line === undefined) return;
    // Names were checked above; a plan of nothing is an empty name all the same.
    if (plan === null) {
      lines[at] = { name: line.name, outcome: 'empty' };
      return;
    }
    // A line joined to an entry this same hand-over made counts as added with it.
    const made = plans.slice(0, j).some((p) => p !== null && !p.joined && p.id === plan.id);
    lines[at] = {
      name: line.name,
      outcome: plan.joined && !made ? 'joined' : 'added',
      id: plan.id,
    };
  });
  const writes = put.map((p) => ({
    key: p.key,
    before: storedValue(records, p.key),
    after: p.value,
  }));
  return { edit: put.length === 0 ? {} : { put }, outcome: { lines, writes } };
};

/**
 * Undo of a hand-over, from the stored values: a record that is still exactly what the
 * hand-over wrote goes back (a new entry is removed, a joined one gets its value before); one
 * that was ticked, edited or removed since is left as it is.
 */
export const undoHandOverEdit = (
  records: readonly StoredRecord[],
  writes: readonly ListWrite[],
): { edit: ListEdit; outcome: UndoOutcome } => {
  const put: Put[] = [];
  const remove: string[] = [];
  const outcome: UndoOutcome = { undone: [], kept: [], restored: [], gone: [], bought: [] };
  for (const write of writes) {
    const now = storedValue(records, write.key);
    if (now === undefined || !sameValue(now, write.after)) {
      outcome.kept.push(write.key);
      if (now === undefined) outcome.gone.push(write.key);
      else if ((now as { bought?: unknown }).bought !== undefined) outcome.bought.push(write.key);
      continue;
    }
    outcome.undone.push(write.key);
    if (write.before === undefined) remove.push(write.key);
    else {
      put.push({ key: write.key, value: write.before as Record<string, unknown> });
      outcome.restored.push(write.key);
    }
  }
  return { edit: { put, remove }, outcome };
};

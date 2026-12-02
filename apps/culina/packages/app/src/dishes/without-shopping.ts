// "Without shopping": which dishes the staples alone allow (docs/behaviour.md, One filter over
// every dish). The finder is asked as for "Only with what I have" (./ready-now.ts), with a stock
// made here, in memory, of the items marked as always there and nothing else; nothing is written
// to the stock. A frame whose filling as chosen asks for more is asked again with the other
// fillings of its slots, and the one the staples allow is named. Nothing is judged here: every
// answer is the finder's.
import {
  chooseAlternative,
  isDishOfItsOwn,
  slotAlternatives,
  withoutAlternatives,
} from '@culina/engine';
import type { Classic } from '@culina/engine';
import { entryKey } from '../browse/entry';
import { chooseFilling, withChoices } from '../classics/choices';
import { classicOf, classics } from '../classics/content';
import { classicsWithin } from '../cook/classic-finder';
import { shippedNow } from '../cook/entries';
import type { Shipped } from '../cook/finder';
import type { CookSource } from '../cook/input';
import { cookToday, notebookSource } from '../cook/source';
import { listGoneStaples } from '../notebook';
import { readyKeysOf } from './ready-now';

/** Slot index to the id of the component that fills it. */
export type Filling = ReadonlyMap<number, string>;

export interface WithoutShopping {
  /** The keys of the entries whose every required line the staples cover. */
  keys: Set<string>;
  /**
   * For a frame the staples cover only with another filling than the one chosen: its id and the
   * slots to fill otherwise. Its key is among `keys`.
   */
  fillings: Map<string, Filling>;
}

/** The source with the staples as its whole stock: the ingredients marked as always there. */
export const staplesOnly = (source: CookSource): CookSource => ({
  ...source,
  stock: source.stock.filter((i) => i.ref.kind === 'ingredient' && i.always === true),
});

/** True when at least one ingredient is marked as always there. */
export const hasStaples = (source: CookSource): boolean => staplesOnly(source).stock.length > 0;

/** Every other filling of a frame: per slot the component in it or one of its alternatives. */
const otherFillings = (frame: Classic): Filling[] => {
  let all: Map<number, string>[] = [new Map()];
  frame.slots.forEach((slot, index) => {
    const others = slotAlternatives(frame, slot);
    if (others.length === 0) return;
    all = all.flatMap((f) => [f, ...others.map((c) => new Map(f).set(index, c.id))]);
  });
  // The fewest slots changed first; the order of the file breaks a tie (the sort is stable).
  return all.filter((f) => f.size > 0).sort((a, b) => a.size - b.size);
};

/** The frame as cooked with the filling, or undefined when a slot did not take its component. */
const filled = (frame: Classic, filling: Filling): Classic | undefined => {
  let out = frame;
  for (const [index, id] of filling) out = chooseAlternative(out, index, id);
  const taken = [...filling].every(([index, id]) => out.slots[index]?.ref?.id === id);
  return taken ? withoutAlternatives(out) : undefined;
};

/**
 * What the staples alone allow on `today`; pure.
 *
 * @param shipped - The shipped dishes as they are listed (a frame as the cook chose it).
 * @param frames - The shipped files with the alternatives of their slots and the cook's choices
 *   (`withChoices`); a file without alternatives is not looked at. Default: none.
 */
export const withoutShoppingOf = (
  source: CookSource,
  today: string,
  shipped: Shipped,
  frames: readonly Classic[] = [],
): WithoutShopping => {
  const staples = staplesOnly(source);
  const keys = readyKeysOf(staples, today, shipped);
  const fillings = new Map<string, Filling>();
  if (staples.stock.length === 0) return { keys, fillings };
  // Every other filling of every frame not covered as chosen, under a name of its own, so that
  // the finder is asked once for all of them.
  const asked = new Map<string, { frame: string; filling: Filling }>();
  const variants: Classic[] = [];
  for (const frame of frames) {
    if (keys.has(entryKey('shipped', frame.id))) continue;
    otherFillings(frame).forEach((filling, n) => {
      const dish = filled(frame, filling);
      if (dish === undefined) return;
      const id = `${frame.id}\u0000${n}`;
      asked.set(id, { frame: frame.id, filling });
      variants.push({ ...dish, id });
    });
  }
  if (variants.length === 0) return { keys, fillings };
  const found = classicsWithin(variants, staples, shipped.catalogue, today, 0, shipped.lang);
  if (!found.ok) return { keys, fillings };
  const covered = new Set(found.candidates.filter((c) => c.complete).map((c) => c.id));
  // In the order asked: the first covered filling of a frame is the one with the fewest changes.
  for (const [id, { frame, filling }] of asked) {
    if (!covered.has(id) || fillings.has(frame)) continue;
    fillings.set(frame, filling);
    keys.add(entryKey('shipped', frame));
  }
  return { keys, fillings };
};

/**
 * Gives each frame the filling the staples allow, as if the cook had chosen it on its page
 * (`chooseFilling`: kept while the app is open, never stored), so that the list, the frame's page,
 * cooking and Keep show the dish that needs no shopping. The entries are to be read again after.
 */
export const applyFillings = (fillings: ReadonlyMap<string, Filling>): void => {
  for (const [id, filling] of fillings) {
    const frame = classicOf(id);
    if (frame === undefined) continue;
    for (const [index, component] of filling) chooseFilling(frame, index, component);
  }
};

/** The shipped files with the alternatives of their slots and the cook's choices. */
export const framesNow = (): Classic[] => classics().filter(isDishOfItsOwn).map(withChoices);

/**
 * The keys of the entries the staples alone allow today. A frame they allow only with another
 * filling than the one chosen gets that filling (`applyFillings`).
 */
export const withoutShoppingNow = (): Set<string> => {
  const found = withoutShoppingOf(notebookSource(), cookToday(), shippedNow(), framesNow());
  applyFillings(found.fillings);
  return found.keys;
};

/** True when the notebook has at least one staple, there or out (gone, on the list). */
export const staplesSetUp = (): boolean =>
  hasStaples(notebookSource()) || listGoneStaples().length > 0;

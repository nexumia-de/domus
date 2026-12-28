// "What it can become" (issue 38, docs/behaviour.md#cooking-now): the dishes the finder allows with
// what is ticked in the pan and the staples, and nothing else. The stock is made here, in memory:
// one presence-only item per pan ingredient and one always-there item per staple; nothing is
// written to the stock. A frame is asked again with each other filling of its slots, and the
// filling that uses the most of the pan is the one offered. Ranked by how many pan ingredients a
// dish uses, then what is only the food itself last, then by fewest lacking foods; a dish that uses
// none is left out, and so is one that lacks more than `MAX_LACKING`, unless nothing within that
// puts the pan's foods together (`offerable`). Every status is the finder's; this file only counts and orders. Pure: `today` and
// every record come in. The work comes in steps (`panDishesSteps`), so a screen can draw between.
import { makeable, rankCandidates } from '@culina/engine';
import type {
  Classic,
  ClassicCandidate,
  MakeableCandidate,
  MakeableLineReport,
} from '@culina/engine';
import type { DishEntry } from '../browse/entry';
import { entryKey } from '../browse/entry';
import { classicsAsker, withCatalogue } from '../cook/classic-finder';
import type { Shipped } from '../cook/finder';
import { cookInput } from '../cook/input';
import type { CookSource } from '../cook/input';
import { classicRow, classicLookup } from '../cook/classic-rows';
import { lookupOf } from '../cook/lookup';
import { cookRow } from '../cook/rows';
import type { IngredientRecord, StockRecord } from '../records';
import { filled, otherFillings, type Filling } from './fillings';
import { dishOf } from './ideas';

/** The most foods an offered dish may lack (the rule of issue 38), each counted once. */
export const MAX_LACKING = 3;

/**
 * The most it may lack when no dish within `MAX_LACKING` puts the foods together, that is uses two
 * of them, or the one that is ticked (issue 228): a dish of both with a longer list says more than
 * "nothing". Chicken, cauliflower and rice have no dish of two within three foods; the rice plate
 * with chicken lacks five.
 */
export const MAX_LACKING_TOGETHER = 5;

/** Salt: like water, it does not make a dish of a food. */
const SALT = 'fdc-173468';

/**
 * Shipped dishes and other fillings asked of the finder in one step. One pass over all of them
 * takes about 50 ms in a browser on a desktop and a quarter of a second with the CPU slowed four
 * times, where a step of 8 stays below 20 ms.
 */
export const STEP = 8;

export interface PanDish {
  entry: DishEntry;
  /** The pan's ingredients the dish uses, in the order of the pan. */
  uses: string[];
  /** Foods missing or short, as the finder counts them: each once, however many lines use it. */
  lacking: number;
  /** Those foods, named in the finder's words. */
  lacks: string[];
  /** A frame offered with another filling than the one chosen: slot index to component. */
  filling?: Filling;
}

export interface PanDishesInput {
  /** The notebook: its ingredients, components and dishes. Its stock is not read. */
  source: CookSource;
  /** The ingredient ids ticked in the pan. */
  pan: readonly string[];
  /** The ingredient ids assumed there: the staples. */
  staples: readonly string[];
  today: string;
  /** The shipped dishes as they are listed (a frame as the cook chose it). */
  shipped: Shipped;
  /** The shipped files with the alternatives of their slots and the cook's choices. */
  frames: readonly Classic[];
  /** The dishes that may be offered (none marked "Not for me"), by entry key. */
  entries: ReadonlyMap<string, DishEntry>;
  /** "Without meat and fish" is on. */
  meatFree: boolean;
}

const PAN = 'pan\u0000';
const STAPLE = 'staple\u0000';

/** The stock the finder sees: the pan and the staples, a staple in the pan once, as the pan's. */
export const panStock = (pan: readonly string[], staples: readonly string[]): StockRecord[] => [
  ...pan.map((id) => ({ id: `${PAN}${id}`, ref: { kind: 'ingredient' as const, id } })),
  ...staples
    .filter((id) => !pan.includes(id))
    .map((id) => ({
      id: `${STAPLE}${id}`,
      ref: { kind: 'ingredient' as const, id },
      always: true as const,
    })),
];

/** Every line that is there, with the lines of its sub-components. */
const walk = (lines: readonly MakeableLineReport[]): MakeableLineReport[] =>
  lines.flatMap((l) => [l, ...walk(l.parts ?? [])]);

/** The pan's ingredients whose items a line of the candidate takes, in the order of the pan. */
const usesOf = (c: MakeableCandidate | ClassicCandidate, pan: readonly string[]): string[] => {
  const items = new Set(
    walk(c.lines)
      .filter((l) => l.status !== 'missing')
      .flatMap((l) => l.items),
  );
  return pan.filter((id) => items.has(`${PAN}${id}`));
};

/** The lines a cook reads: of a sub-component its own lines. */
const leaves = (lines: readonly MakeableLineReport[]): MakeableLineReport[] =>
  lines.flatMap((l) => (l.parts === undefined ? [l] : leaves(l.parts)));

/** The food by itself: nothing but one food, water and salt ("Plain steamed rice", a boiled egg). */
const plainOf = (c: MakeableCandidate | ClassicCandidate): boolean => {
  const foods = leaves(c.lines).filter((l) => l.source !== 'kitchen' && l.ref?.id !== SALT);
  return new Set(foods.map((l) => l.ref?.id)).size <= 1;
};

/**
 * What may be offered: within `MAX_LACKING`, and, where nothing there puts the pan's foods together,
 * what does so within `MAX_LACKING_TOGETHER`.
 */
const offerable = (found: readonly Found[], pan: readonly string[]): Found[] => {
  const together = (f: Found): boolean => f.uses.length >= Math.min(2, pan.length);
  const near = found.filter((f) => f.lacking <= MAX_LACKING);
  return near.some(together) ? near : found.filter((f) => f.lacking <= MAX_LACKING || together(f));
};

interface Found extends PanDish {
  /** Nothing but the ticked food itself: last. */
  plain: boolean;
  /** How many slots the filling changes; fewer first on a tie. */
  changes: number;
}

const better = (a: Found, b: Found): number =>
  b.uses.length - a.uses.length ||
  Number(a.plain) - Number(b.plain) ||
  a.lacking - b.lacking ||
  a.changes - b.changes;

/**
 * `panDishesOf` in steps: the first `next()` does nothing, the next asks about the own dishes,
 * one builds the fillings of each frame, and each after asks the finder about at most `step`
 * shipped dishes or fillings; the last returns the dishes. The finder ranks by a
 * total order, so the chunks ranked again are the list of one call (engine `rankCandidates`).
 */
export function* panDishesSteps(
  input: PanDishesInput,
  limit = 5,
  step = STEP,
): Generator<void, PanDish[]> {
  const { pan, entries, shipped } = input;
  if (pan.length === 0) return [];
  const stock = panStock(pan, input.staples);
  const source: CookSource = {
    ...input.source,
    ingredients: withCatalogue(input.source.ingredients, shipped.catalogue),
    stock,
  };
  const found: Found[] = [];
  yield;
  const own = makeable(cookInput(source, input.today, { maxMissing: MAX_LACKING_TOGETHER }));
  if (own.ok) {
    const look = lookupOf(source);
    for (const c of own.candidates) {
      if (c.kind !== 'dish') continue;
      const entry = entries.get(entryKey('own', c.id));
      if (entry === undefined || (input.meatFree && entry.meatFree !== true)) continue;
      const uses = usesOf(c, pan);
      if (uses.length === 0) continue;
      const { lacks } = cookRow(c, look, () => []);
      found.push({ entry, uses, lacking: c.lacking, lacks, plain: plainOf(c), changes: 0 });
    }
  }
  // Each frame with each other filling, under a name of its own, so the finder is asked once.
  const asked = new Map<string, { frame: string; filling: Filling }>();
  const variants: Classic[] = [];
  for (const frame of input.frames) {
    yield;
    otherFillings(frame).forEach((filling, n) => {
      const dish = filled(frame, filling);
      if (dish === undefined) return;
      const id = `${frame.id}\u0000${n}`;
      asked.set(id, { frame: frame.id, filling });
      variants.push({ ...dish, id });
    });
  }
  const all = [...shipped.classics, ...variants];
  const candidates: ClassicCandidate[] = [];
  let ingredients: ReadonlyMap<string, IngredientRecord> | undefined;
  // The stock and the tree are read once for all steps: that takes longer than judging the dishes.
  const ask = classicsAsker(
    source,
    shipped.catalogue,
    input.today,
    MAX_LACKING_TOGETHER,
    shipped.lang,
  );
  for (let at = 0; at < all.length; at += step) {
    yield;
    const chunk = ask(all.slice(at, at + step));
    // As one call: a finder error leaves out every shipped dish.
    if (!chunk.ok) {
      ingredients = undefined;
      break;
    }
    ingredients = chunk.ingredients;
    candidates.push(...chunk.candidates);
  }
  if (ingredients !== undefined) {
    const look = classicLookup(ingredients, lookupOf(source), shipped.lang);
    for (const c of rankCandidates(candidates)) {
      const variant = asked.get(c.id);
      const id = variant?.frame ?? c.id;
      const entry = entries.get(entryKey('shipped', id));
      if (entry === undefined) continue;
      // The dish as chosen is judged by its entry; another filling by the flag of that filling,
      // which says what the filter says (test/frame-options.test.ts).
      const free = variant === undefined ? entry.meatFree === true : c.vegetarian;
      if (input.meatFree && !free) continue;
      const uses = usesOf(c, pan);
      if (uses.length === 0) continue;
      found.push({
        entry,
        uses,
        lacking: c.lacking,
        lacks: classicRow(c, look).lacks,
        plain: plainOf(c),
        changes: variant?.filling.size ?? 0,
        ...(variant === undefined ? {} : { filling: variant.filling }),
      });
    }
  }
  // A shipped dish, its other fillings and the own copy of it are one dish: the best is offered.
  const seen = new Set<string>();
  return offerable(found, pan)
    .sort(better)
    .filter((f) => {
      const dish = dishOf(f.entry);
      if (seen.has(dish)) return false;
      seen.add(dish);
      return true;
    })
    .slice(0, limit)
    .map((f) => ({
      entry: f.entry,
      uses: f.uses,
      lacking: f.lacking,
      lacks: f.lacks,
      ...(f.filling === undefined ? {} : { filling: f.filling }),
    }));
}

/** Every step of `steps` at once: the result. */
export const finished = <T>(steps: Generator<void, T>): T => {
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
};

/** The dishes the pan and the staples allow, best first, at most `limit`. */
export const panDishesOf = (input: PanDishesInput, limit = 5): PanDish[] =>
  finished(panDishesSteps(input, limit));

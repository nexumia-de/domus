// "What it can become" (issue 38, docs/behaviour.md#cooking-now): the dishes the finder allows with
// what is ticked in the pan and the staples, and nothing else. The stock is made here, in memory:
// one presence-only item per pan ingredient and one always-there item per staple; nothing is
// written to the stock. A frame is asked again with each other filling of its slots, and the
// filling that uses the most of the pan is the one offered. Ranked by how many pan ingredients a
// dish uses, then by fewest lacking lines; a dish that uses none or lacks more than `MAX_LACKING`
// is left out. Every status is the finder's; this file only counts and orders. Pure: `today` and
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
import { classicsWithin, withCatalogue } from '../cook/classic-finder';
import type { Shipped } from '../cook/finder';
import { cookInput } from '../cook/input';
import type { CookSource } from '../cook/input';
import { classicRow, classicLookup } from '../cook/classic-rows';
import { lookupOf } from '../cook/lookup';
import { cookRow } from '../cook/rows';
import type { IngredientRecord, StockRecord } from '../records';
import { filled, otherFillings, type Filling } from './fillings';
import { dishOf } from './ideas';

/** The most required lines an offered dish may lack (the issue's rule). */
export const MAX_LACKING = 3;

/**
 * Shipped dishes and other fillings asked of the finder in one step. One pass over all of them
 * takes about half a second on a desktop and two on a slow phone; a step of 8 stays near 50 ms.
 */
export const STEP = 8;

export interface PanDish {
  entry: DishEntry;
  /** The pan's ingredients the dish uses, in the order of the pan. */
  uses: string[];
  /** Required lines missing or short, as the finder counts them. */
  lacking: number;
  /** Those lines, named in the finder's words. */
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

interface Found extends PanDish {
  /** How many slots the filling changes; fewer first on a tie. */
  changes: number;
}

const better = (a: Found, b: Found): number =>
  b.uses.length - a.uses.length || a.lacking - b.lacking || a.changes - b.changes;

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
  const own = makeable(cookInput(source, input.today, { maxMissing: MAX_LACKING }));
  if (own.ok) {
    const look = lookupOf(source);
    for (const c of own.candidates) {
      if (c.kind !== 'dish') continue;
      const entry = entries.get(entryKey('own', c.id));
      if (entry === undefined || (input.meatFree && entry.meatFree !== true)) continue;
      const uses = usesOf(c, pan);
      if (uses.length === 0) continue;
      const { lacks } = cookRow(c, look, () => []);
      found.push({ entry, uses, lacking: c.lacking, lacks, changes: 0 });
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
  for (let at = 0; at < all.length; at += step) {
    yield;
    const chunk = classicsWithin(
      all.slice(at, at + step),
      source,
      shipped.catalogue,
      input.today,
      MAX_LACKING,
      shipped.lang,
    );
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
    const best = new Map<string, Found>();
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
      const one: Found = {
        entry,
        uses,
        lacking: c.lacking,
        lacks: classicRow(c, look).lacks,
        changes: variant?.filling.size ?? 0,
        ...(variant === undefined ? {} : { filling: variant.filling }),
      };
      const before = best.get(id);
      if (before === undefined || better(one, before) < 0) best.set(id, one);
    }
    found.push(...best.values());
  }
  // A shipped dish and the own copy of it are one dish: the better of the two is offered.
  const seen = new Set<string>();
  return found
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

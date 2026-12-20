// What the app says a pan still needs: for each taste nothing in the pan brings (at most four), up to
// three ingredients from a short curated list for that taste (data/taste-needs.json): what is in the
// staples first, then what cooks combine with the pan (the kitchen affinities), each with the pan's
// ingredients it goes with; and which of the foods named had their basic tastes measured, not judged. Pure but for the names it is given; the words are in
// ../strings-taste.ts.
import { needHints, panEffects, tasteKey } from '@culina/engine';
import type { NeedCandidate, NeedEffect, TasteTable } from '@culina/engine';
import type { Below, Lookup } from '../characters/classes';
import { ingredientMeatFree } from '../characters/ingredient-meat-free';
import { chainOf, provenWith, type AffinityTable } from '../pairing/affinity';
import type { PairingLine, PairingNames } from '../pairing/view';
import { MEASURED_IDS, NEED_LISTS, TASTE_EFFECTS_TABLE } from './table';

export interface TasteOffer {
  /** The catalogue ingredient or group suggested. */
  ingredient: string;
  name: string;
  /** The names of the pan's lines cooks combine it with (kitchen affinities). */
  with: string[];
}

export interface TasteNeed {
  effect: NeedEffect;
  /** Empty when nothing that brings the effect fits. */
  offers: TasteOffer[];
}

export interface TasteView {
  /** The effects nothing in the pan brings, each with what could bring it; empty when covered. */
  needs: TasteNeed[];
  /** The names of the pan's lines the table does not name: not counted, so a need may be wrong. */
  unknown: string[];
  /**
   * The names of the pan's lines and of the offers whose basic tastes a panel measured (their
   * entry is in data/taste-measured.json), the pan first, each once.
   */
  measured: string[];
}

/** How many of the pan's ingredients an offer names. */
const WITH_NAMES = 3;

/** What `tasteView` reads besides the pan; every part has the shipped data as its default. */
export interface TasteOptions {
  /** Which suggestions may be made; where "Without meat and fish" is set, `knownWithoutMeatAndFish`. */
  allowed?: (id: string) => boolean;
  /** The ingredients always in the kitchen; one of them, or its kin, ranks an offer first. */
  staples?: ReadonlySet<string>;
  table?: TasteTable;
  lists?: Readonly<Record<NeedEffect, readonly string[]>>;
  measuredIds?: ReadonlySet<string>;
}

/**
 * Whether the catalogue knows an ingredient to be without meat and fish, judged as the dish
 * filter judges a line (`meatFreeOf`): false for meat, fish and anything of an animal's body, and
 * for an ingredient whose class the catalogue cannot tell.
 */
export const knownWithoutMeatAndFish = (id: string, lookup: Lookup, below: Below): boolean =>
  ingredientMeatFree(id, lookup, below) === true;

/** @param lines - the ingredients of the pan or dish. */
export function tasteView(
  lines: readonly PairingLine[],
  names: PairingNames,
  affinities: AffinityTable,
  options: TasteOptions = {},
): TasteView {
  const table = options.table ?? TASTE_EFFECTS_TABLE;
  const lists = options.lists ?? NEED_LISTS;
  const allowed = options.allowed ?? (() => true);
  const staples = options.staples ?? new Set<string>();
  const measuredIds = options.measuredIds ?? MEASURED_IDS;
  const ids = [...new Set(lines.map((l) => l.ingredient))];
  const { unknown } = panEffects(ids, table, names.parentOf);
  const nameOf = new Map(lines.map((l) => [l.ingredient, l.name]));
  const pairedWith = (id: string): string[] =>
    ids.filter((line) => provenWith(id, line, affinities, names.parentOf));
  const isStaple = (id: string): boolean => {
    const own = chainOf(id, names.parentOf);
    return [...staples].some((s) => own.includes(s) || chainOf(s, names.parentOf).includes(id));
  };
  const candidates = {} as Record<NeedEffect, NeedCandidate[]>;
  for (const effect of Object.keys(lists) as NeedEffect[])
    candidates[effect] = lists[effect]
      .filter(allowed)
      .map((key) => ({ key, staple: isStaple(key), pairs: pairedWith(key).length }));
  const needs = needHints(ids, candidates, table, names.parentOf).map((need) => ({
    effect: need.effect,
    offers: need.offers.map((offer) => ({
      ingredient: offer.key,
      name: names.nameOf(offer.key),
      with: pairedWith(offer.key)
        .slice(0, WITH_NAMES)
        .map((id) => nameOf.get(id) ?? id),
    })),
  }));
  const isMeasured = (id: string): boolean =>
    measuredIds.has(tasteKey(id, table, names.parentOf) ?? '');
  const measured = [
    ...ids.filter(isMeasured).map((id) => nameOf.get(id) ?? id),
    ...needs.flatMap((need) =>
      need.offers.filter((o) => isMeasured(o.ingredient)).map((o) => o.name),
    ),
  ];
  return {
    needs,
    unknown: unknown.map((id) => nameOf.get(id) ?? id),
    measured: [...new Set(measured)],
  };
}

// What the app says a pan still needs: for each of the effects most savoury dishes want that
// nothing in the pan brings, up to three ingredients that bring it and do not fit the pan badly
// (the band of `fitView`), each with the pan's ingredients it goes with, and which of the foods named
// had their basic tastes measured, not judged. Pure but for the names it is given; the words are in
// ../strings-taste.ts.
import { panEffects, tasteHints, tasteKey } from '@culina/engine';
import type { HintEffect, TasteTable } from '@culina/engine';
import type { Below, Lookup } from '../characters/classes';
import { ingredientMeatFree } from '../characters/ingredient-meat-free';
import type { AffinityTable } from '../pairing/affinity';
import type { LoadedPairings } from '../pairing/load';
import { fitView } from '../pairing/view';
import type { PairingLine, PairingNames } from '../pairing/view';
import { HINT_CANDIDATES, MEASURED_IDS, TASTE_EFFECTS_TABLE } from './table';

export interface TasteOffer {
  /** The catalogue ingredient or group suggested. */
  ingredient: string;
  name: string;
  /** The names of the pan's lines it goes with: the project's own pairs first, then the data. */
  with: string[];
}

export interface TasteNeed {
  effect: HintEffect;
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

/**
 * Whether the catalogue knows an ingredient to be without meat and fish, judged as the dish
 * filter judges a line (`meatFreeOf`): false for meat, fish and anything of an animal's body, and
 * for an ingredient whose class the catalogue cannot tell.
 */
export const knownWithoutMeatAndFish = (id: string, lookup: Lookup, below: Below): boolean =>
  ingredientMeatFree(id, lookup, below) === true;

/**
 * @param lines - the ingredients of the pan or dish.
 * @param allowed - which suggestions may be made; where "Without meat and fish" is set,
 *   `knownWithoutMeatAndFish`.
 */
export function tasteView(
  lines: readonly PairingLine[],
  loaded: LoadedPairings,
  names: PairingNames,
  affinities: AffinityTable,
  allowed: (id: string) => boolean = () => true,
  table: TasteTable = TASTE_EFFECTS_TABLE,
  candidates: readonly string[] = HINT_CANDIDATES,
  measuredIds: ReadonlySet<string> = MEASURED_IDS,
): TasteView {
  const ids = [...new Set(lines.map((l) => l.ingredient))];
  const { unknown } = panEffects(ids, table, names.parentOf);
  const fits = fitView(lines, candidates.filter(allowed), loaded, names, affinities);
  const rowOf = new Map(fits.rows.map((row) => [row.ingredient, row]));
  const nameOf = new Map(lines.map((l) => [l.ingredient, l.name]));
  const needs = tasteHints(
    ids,
    fits.rows.map((row) => ({ key: row.ingredient, band: row.band })),
    table,
    names.parentOf,
  ).map((hint) => ({
    effect: hint.effect,
    offers: hint.offers.map((offer) => {
      const row = rowOf.get(offer.key);
      return {
        ingredient: offer.key,
        name: names.nameOf(offer.key),
        with: [...new Set([...(row?.proven ?? []), ...(row?.with ?? [])])].slice(0, WITH_NAMES),
      };
    }),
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

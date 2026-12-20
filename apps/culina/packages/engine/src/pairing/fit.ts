// How well every candidate fits with what is in the pan, in bands. The caller's own table of
// kitchen affinities (`options.proven`) comes first: a candidate that cooks combine with several
// of the pan's ingredients is `strong`, with one `some`. Only then the flavour data: the score is the
// one of `pairingsForDish` (how far a candidate stands out with the pan's ingredients, measured
// against what is usual for it); every candidate gets one and a band from fixed thresholds, `maybe`
// from `FIT_SOME` on, else `little`. Shared flavour molecules are a tie-breaker and a weaker last
// band, never "strong" on their own. A candidate neither table can speak for has the band `none`
// and comes last: it is not a bad fit.
// The thresholds were read from the shipped data: docs/engine-rules.md#pairing-fit-in-bands.
import { MIN_MOLECULES, moleculeWeights, pairingBaselines, standOut } from './pair';
import type {
  FitBand,
  FitItem,
  FitOptions,
  IngredientFit,
  PairingBaseline,
  PairingData,
  PairingEntity,
} from './types';

/** A score at or above this is a strong fit. */
export const FIT_STRONG = 0.75;
/** A score at or above this, and below `FIT_STRONG`, is some fit; below it, little. */
export const FIT_SOME = 0.25;

/** Stands in for the score of a candidate only the caller's table speaks for; below every score. */
const NO_SCORE = -1e9;

const BAND_ORDER: Record<FitBand, number> = { strong: 0, some: 1, maybe: 2, little: 3, none: 4 };

/** The band of a flavour score alone: the thresholds the shipped data was read against. */
export const bandOf = (score: number): Exclude<FitBand, 'none'> =>
  score >= FIT_STRONG ? 'strong' : score >= FIT_SOME ? 'some' : 'little';

/**
 * Every candidate with its band, by score (best first), then entity id, then the order given; the
 * candidates with the band `none` after them, in the order given. A candidate whose key is in the
 * pan is left out. One that stands for the same entity as an item of the pan is kept and measured
 * against the rest of the pan: the same entity is of the same family and counts 0, as in
 * `pairingsForDish`.
 * @param baselines `pairingBaselines` of the candidates' entities, for a caller that asks often.
 */
export function pairingFit(
  pan: readonly FitItem[],
  candidates: readonly FitItem[],
  data: PairingData,
  options: FitOptions = {},
  weights: ReadonlyMap<number, number> = moleculeWeights(data),
  baselines: ReadonlyMap<number, PairingBaseline> = pairingBaselines(
    data,
    new Set(candidates.flatMap((c) => (c.entity === undefined ? [] : [c.entity]))),
    options,
    weights,
  ),
): IngredientFit[] {
  const minMolecules = options.minMolecules ?? MIN_MOLECULES;
  const byId = new Map(data.entities.map((e) => [e.id, e]));
  const panKeys = new Set(pan.map((p) => p.key));
  const panEntities = new Set(pan.flatMap((p) => (p.entity === undefined ? [] : [p.entity])));
  // The first item of the pan that stands for an entity names it.
  const keyOf = new Map<number, string>();
  for (const item of pan) {
    if (item.entity !== undefined && !keyOf.has(item.entity)) keyOf.set(item.entity, item.key);
  }
  const dish = data.entities.filter((e) => panEntities.has(e.id) && e.molecules.length > 0);
  const scores = new Map<number, { score: number; with: string[] } | undefined>();
  const scoreOf = (entity: PairingEntity | undefined) => {
    if (entity === undefined || dish.length === 0) return undefined;
    if (scores.has(entity.id)) return scores.get(entity.id);
    const usual = baselines.get(entity.id);
    const found =
      entity.molecules.length < minMolecules || !usual || !(usual.spread > 0)
        ? undefined
        : standOut(entity, dish, usual, options, weights);
    const out =
      found === undefined
        ? undefined
        : { score: found.score, with: found.with.map((id) => keyOf.get(id) as string) };
    scores.set(entity.id, out);
    return out;
  };
  const needed = Math.min(2, panKeys.size);
  const scored: {
    fit: IngredientFit;
    rank: number;
    weight: number;
    score: number;
    entity: number;
    at: number;
  }[] = [];
  const unknown: IngredientFit[] = [];
  candidates.forEach((candidate, at) => {
    if (panKeys.has(candidate.key)) return;
    const strengths = new Map<string, number>();
    for (const key of panKeys) {
      const found = options.proven?.(candidate.key, key) ?? false;
      const strength = found === true ? 1 : found === false ? 0 : found;
      if (strength > 0) strengths.set(key, strength);
    }
    const proven = [...strengths.keys()];
    const weight = [...strengths.values()].reduce((sum, v) => sum + v, 0);
    const entity = candidate.entity === undefined ? {} : { entity: candidate.entity };
    const fit = scoreOf(candidate.entity === undefined ? undefined : byId.get(candidate.entity));
    if (fit === undefined && proven.length === 0) {
      unknown.push({ key: candidate.key, ...entity, band: 'none', with: [], proven });
      return;
    }
    const band: FitBand =
      proven.length > 0
        ? proven.length >= needed
          ? 'strong'
          : 'some'
        : (fit as { score: number }).score >= FIT_SOME
          ? 'maybe'
          : 'little';
    scored.push({
      fit: {
        key: candidate.key,
        ...entity,
        band,
        ...(fit === undefined ? {} : { score: fit.score }),
        with: fit === undefined ? [] : fit.with,
        proven,
      },
      rank: BAND_ORDER[band],
      weight,
      score: fit === undefined ? NO_SCORE : fit.score,
      entity: candidate.entity ?? Number.MAX_SAFE_INTEGER,
      at,
    });
  });
  scored.sort(
    (a, b) =>
      a.rank - b.rank ||
      b.fit.proven.length - a.fit.proven.length ||
      b.weight - a.weight ||
      b.score - a.score ||
      a.entity - b.entity ||
      a.at - b.at,
  );
  return [...scored.map((s) => s.fit), ...unknown];
}

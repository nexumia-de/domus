// Whether one ingredient is without meat and fish, as the dish filter judges its lines
// (`meatFreeOf`, ./meat-free.ts): false for meat, fish or another food of an animal's
// body, true only when the catalogue knows it, otherwise not known. Pure but for the lookups.
import { lineOf } from './classes';
import type { Below, Lookup } from './classes';
import { meatFreeOf } from './meat-free';

/** `false`: meat or fish; `true`: known to be without; `undefined`: the catalogue cannot tell. */
export const ingredientMeatFree = (id: string, lookup: Lookup, below: Below): boolean | undefined =>
  meatFreeOf(
    { lines: [lineOf(id, undefined, lookup, below)], techniques: [], stepsKnown: false },
    lookup,
    below,
  );

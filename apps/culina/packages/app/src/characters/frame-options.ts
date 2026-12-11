// Whether a frame is without meat and fish when some of its parts are ingredients, not recipes
// (docs/classic-format.md, A frame): the recipes' flag is in the file, the ingredients are judged
// as the filter judges a dish of the notebook (`meatFreeOf`), so that each option, chosen on the
// dish screen, counts as the ingredient it is.
import type { Classic } from '@culina/engine';
import { catalogueBelow } from './below';
import { factsOfClassic } from './classic';
import type { Below, Lookup } from './classes';
import { meatFreeOf } from './meat-free';

/**
 * `classic.vegetarian` (the parts taken from recipes, kept by `chooseAlternative`) and, when the
 * frame has components without `from` (ingredients), whether every one of them is known to be
 * without meat and fish. `undefined` when an ingredient cannot be judged, as for a dish of the
 * notebook; a dish that is no frame, or a frame of recipes only, keeps its file's flag.
 */
export const meatFreeWithOptions = (
  classic: Classic,
  lookup: Lookup,
  below: Below = catalogueBelow,
): boolean | undefined => {
  const options = (classic.components ?? []).filter((c) => c.from === undefined);
  if (classic.frame !== true || options.length === 0 || classic.vegetarian === false)
    return classic.vegetarian;
  const ids = new Set(options.map((c) => c.id));
  const slots = classic.slots.filter((s) => s.ref?.kind === 'component' && ids.has(s.ref.id));
  const facts = factsOfClassic({ ...classic, components: options, slots }, lookup, below);
  return facts === undefined ? undefined : meatFreeOf(facts, lookup, below);
};

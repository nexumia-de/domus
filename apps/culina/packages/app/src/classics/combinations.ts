// The named combinations of a frame against the cook's choice (docs/behaviour.md#what-a-frame-says):
// which one the dish shows now, and filling every slot as one says. The web page's buttons and the
// native app's rows both ask here; the choice itself is ./choices.ts, in memory only. No DOM.
import type { Classic, Lang } from '@culina/engine';
import { chooseFilling, fillingChoices } from './choices';
import { combinationFilling, combinationViews, type CombinationView } from './framework-view';

/** What the combination puts into a slot of the shipped frame: its own pick, else the shipped one. */
const fillingOf = (classic: Classic, combination: CombinationView, slot: number): string => {
  const ref = classic.slots[slot]?.ref;
  return combinationFilling(combination, slot, ref?.kind === 'component' ? ref.id : '');
};

/** One combination by name, and whether the dish shows it now (also when chosen slot by slot). */
export interface CombinationChoice {
  name: string;
  shown: boolean;
}

/** The combinations of a shipped frame, in its order; empty for a dish without any. */
export const combinationChoices = (classic: Classic, lang: Lang): CombinationChoice[] => {
  const choices = fillingChoices(classic, lang);
  return combinationViews(classic, lang).map((combination) => ({
    name: combination.name,
    shown: choices.every((c) => c.current === fillingOf(classic, combination, c.slotIndex)),
  }));
};

/**
 * Fills every slot that has a choice as the combination says, the shipped filling where it names
 * none, for as long as the app runs.
 *
 * @param index - The combination's place in `combinationChoices`; an unknown one changes nothing.
 * @returns whether the dish changed.
 */
export const chooseCombination = (classic: Classic, lang: Lang, index: number): boolean => {
  const combination = combinationViews(classic, lang)[index];
  if (combination === undefined) return false;
  let changed = false;
  for (const c of fillingChoices(classic, lang))
    changed =
      chooseFilling(classic, c.slotIndex, fillingOf(classic, combination, c.slotIndex)) || changed;
  return changed;
};

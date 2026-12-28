// The two phases of one set of ticked ingredients (issue 228), and their words: "What I have", where
// the cook ticks what is at hand and sees what it can become, and "Cooking now", where the same
// ingredients are in the pan and the order they go in, when to add and what may still be missing
// count. Pure.
import type { cookingStrings } from '../strings-cooking';

export type Phase = 'have' | 'cooking';

/** The texts of a phase: the shared ones with those of "What I have" in their place. */
export const phaseWords = (t: typeof cookingStrings, phase: Phase): typeof cookingStrings =>
  phase === 'have' ? { ...t, ...t.have } : t;

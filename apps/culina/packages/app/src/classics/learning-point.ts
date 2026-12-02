// Today's learning point of a dish: of the techniques its steps name, the first in step order that
// the user has not marked as learned. Pure: no DOM, no clock, no randomness, so the same dish shows
// the same point until it is learned (docs/behaviour.md#todays-learning-point).
import type { Technique } from '@culina/engine';

/** What the choice reads of a step. */
export interface PointStep {
  technique?: Technique;
}

/** The technique to practise and the 0-based index of the step that uses it first. */
export interface LearningPoint {
  technique: Technique;
  at: number;
}

/**
 * The one technique to practise while cooking a dish.
 *
 * @param steps - The steps of the dish in cooking order, all parts together.
 * @param learned - Ids of the techniques the user marked as learned.
 * @returns The first technique in step order that is not learned, or `undefined` when the steps
 *   name none or only learned ones.
 */
export const learningPoint = (
  steps: readonly PointStep[],
  learned: ReadonlySet<string>,
): LearningPoint | undefined => {
  const at = steps.findIndex(
    (step) => step.technique !== undefined && !learned.has(step.technique.id),
  );
  const technique = steps[at]?.technique;
  return technique === undefined ? undefined : { technique, at };
};

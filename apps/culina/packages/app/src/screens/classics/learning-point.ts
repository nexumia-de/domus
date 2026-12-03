// Today's learning point of a dish (docs/behaviour.md#todays-learning-point), drawn in three
// places: the block on the dish page (the technique's note, under the ingredients), the line at
// the start of cooking, and "Got it?" at the end. The choice is `classics/learning-point.ts`.
import type { Lang } from '@culina/engine';
import { pickText } from '@culina/engine';
import type { LearningPoint } from '../../classics/learning-point';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { noteCard, techniquePageLink } from './technique-note';

const t = strings.classics;

/** The block on the dish page: the heading and the technique's note (why, level, sources behind a tap). */
export const pointBlock = ({ technique }: LearningPoint, lang: Lang): HTMLElement => {
  const block = el('section', 'learning-point');
  block.append(
    el('h2', undefined, t.pointHeading),
    noteCard('point', {
      heading: t.noteHeading(pickText(technique.name, lang)),
      text: pickText(technique.watch, lang),
      why: pickText(technique.why, lang),
      level: technique.level,
      sources: technique.sources,
      page: techniquePageLink(technique, lang),
    }),
  );
  return block;
};

/** The line above the first step: the point and the step where it comes up. */
export const pointStart = ({ technique, at }: LearningPoint, lang: Lang): HTMLElement => {
  const line = el('p', 'learning-start');
  line.append(
    el('strong', undefined, `${t.pointHeading}: `),
    `${pickText(technique.name, lang)}. ${t.pointAtStep(at + 1)}`,
  );
  return line;
};

/**
 * "Got it?" after the last step.
 *
 * @param point - The point this cooking practised.
 * @param lang - The content language.
 * @param onAnswer - Called with true for "Yes, mark as learned" and false for "Not yet".
 */
export const pointQuestion = (
  { technique }: LearningPoint,
  lang: Lang,
  onAnswer: (learned: boolean) => void,
): HTMLElement => {
  const box = el('section', 'learning-end');
  const buttons = el('div', 'actions learning-buttons');
  const yes = el('button', 'btn learning-yes', t.pointYes);
  const no = el('button', 'btn quiet learning-no', t.pointNotYet);
  for (const [button, learned] of [
    [yes, true],
    [no, false],
  ] as const) {
    button.type = 'button';
    button.addEventListener('click', () => onAnswer(learned));
    buttons.append(button);
  }
  box.append(
    el('p', 'learning-ask', t.pointAsk),
    el('p', 'note-quiet learning-name', pickText(technique.name, lang)),
    buttons,
  );
  return box;
};

/** What stands in place of the question once it is answered. */
export const pointAnswer = (text: string): HTMLElement => {
  const line = el('p', 'note-quiet learning-answer', text);
  line.setAttribute('role', 'status');
  line.tabIndex = -1;
  return line;
};

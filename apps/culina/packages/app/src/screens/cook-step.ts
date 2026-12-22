// One step of the cooking mode as it is drawn: the step text (the largest text on the screen), what
// the step uses with the amounts for the chosen portions, the timer where it has a time, time and
// temperature, then the teaching below it: the technique note behind one closed line, then the handling rules.
import type { Lang } from '@culina/engine';
import type { StepView } from '../classics/cook-view';
import type { HandlingNote } from '../classics/handling-view';
import { techniques } from '../classics/content';
import { el } from '../shell/el';
import { strings } from '../strings';
import { handlingNote } from './classics/handling-note';
import { lineList } from './classics/recipe';
import type { LineExtra } from './classics/substitute-block';
import { techniqueNote } from './classics/technique-note';

const t = strings.classics;

export interface StepContext {
  /** The name of what is cooked: a step of another part names that part. */
  name: string;
  lang: Lang;
  instead: LineExtra;
  /** The handling rules that apply to this step. */
  rules: readonly HandlingNote[];
  /** The technique of today's learning point, when this is the step that uses it. */
  todayTechnique: string | undefined;
  learn: (technique: string, label: string) => void;
  /** The timer control of a step with a time. */
  timer: (step: number, seconds: number) => HTMLElement;
}

export const stepBody = (step: StepView, ctx: StepContext): HTMLElement => {
  const { lang } = ctx;
  const box = el('div', 'cook-step');
  if (step.component !== ctx.name) box.append(el('p', 'muted', t.stepFrom(step.component)));
  if (step.text !== '') box.append(el('p', 'cook-step-text', step.text));
  if (step.lines.length > 0) {
    const uses = el('section', 'cook-uses');
    uses.append(
      el('h3', undefined, t.usesHeading),
      lineList(step.lines, t.usesHeading, ctx.instead),
    );
    box.append(uses);
  }
  if (step.amountsNote !== undefined) box.append(el('p', 'note-quiet part-note', step.amountsNote));
  const facts = [
    step.time === undefined ? undefined : t.timeLabel(step.time),
    step.temperature === undefined ? undefined : t.temperatureLabel(step.temperature),
  ].filter((x): x is string => x !== undefined);
  if (facts.length > 0) box.append(el('p', 'cook-facts', facts.join(' · ')));
  if (step.seconds !== undefined && step.seconds > 0) {
    box.append(ctx.timer(step.number, step.seconds));
  }
  if (step.note && step.technique !== undefined) {
    const technique = step.technique;
    const learn = el('details', 'cook-learn');
    learn.append(
      el('summary', undefined, strings.cooktools.learnSummary(technique.name[lang])),
      techniqueNote(
        technique,
        lang,
        () => ctx.learn(technique.id, technique.name[lang]),
        technique.id === ctx.todayTechnique,
      ),
    );
    box.append(learn);
  }
  for (const note of ctx.rules) {
    const label = techniques().find((x) => x.id === note.rule.technique)?.name[lang];
    box.append(
      handlingNote(note, lang, () => ctx.learn(note.rule.technique, label ?? note.rule.technique)),
    );
  }
  return box;
};

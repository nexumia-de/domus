// What a framework says, drawn on the dish screen of a frame (docs/behaviour.md#what-a-frame-says):
// the row of named combinations inside "Choose what goes in", the parts and why each is there with
// a link to its technique's page, and the questions behind a tap each. The step "Taste and adjust"
// is a step of the method (dishes/shown.ts). The views are ../../classics/framework-view.ts.
import { pickText } from '@culina/engine';
import type { Classic, Lang, Technique } from '@culina/engine';
import { chooseFilling, fillingChoices } from '../../classics/choices';
import {
  combinationFilling,
  combinationViews,
  questionViews,
  whyViews,
} from '../../classics/framework-view';
import { roleLabel } from '../../components/names';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { strings } from '../../strings';

const t = strings.classics.framework;

/**
 * The named combinations as buttons; a tap fills every slot that has a choice as the combination
 * says (the shipped filling where it names none), and the one the dish shows now is pressed.
 *
 * @param onChosen - Called with the combination's index after a tap changed the dish: draw it again.
 */
export const combinationRow = (
  classic: Classic,
  lang: Lang,
  onChosen: (index: number) => void,
): HTMLElement | undefined => {
  const combinations = combinationViews(classic, lang);
  if (combinations.length === 0) return undefined;
  const choices = fillingChoices(classic, lang);
  const shippedOf = (slot: number): string => {
    const ref = classic.slots[slot]?.ref;
    return ref?.kind === 'component' ? ref.id : '';
  };
  const row = el('div', 'frame-combinations');
  row.setAttribute('role', 'group');
  const label = el('p', 'field-label', t.combinationsLabel);
  label.id = 'frame-combinations-label';
  row.setAttribute('aria-labelledby', label.id);
  row.append(label);
  const buttons = el('div', 'actions');
  combinations.forEach((combination, k) => {
    const pressed = choices.every(
      (c) => c.current === combinationFilling(combination, c.slotIndex, shippedOf(c.slotIndex)),
    );
    const button = el('button', 'btn quiet frame-combination', combination.name);
    button.type = 'button';
    button.dataset['combination'] = String(k);
    button.setAttribute('aria-pressed', String(pressed));
    button.addEventListener('click', () => {
      let changed = false;
      for (const c of choices)
        changed =
          chooseFilling(
            classic,
            c.slotIndex,
            combinationFilling(combination, c.slotIndex, shippedOf(c.slotIndex)),
          ) || changed;
      if (changed) onChosen(k);
    });
    buttons.append(button);
  });
  row.append(buttons);
  return row;
};

/** The parts of the frame and why each is there, with the technique's page where it names one. */
export const whyBlock = (
  classic: Classic,
  lang: Lang,
  techniques: readonly Technique[],
): HTMLElement | undefined => {
  const whys = whyViews(classic, lang, techniques);
  if (whys.length === 0) return undefined;
  const block = el('section', 'frame-why');
  block.append(el('h2', undefined, t.whyHeading));
  const list = el('ul', 'frame-why-list');
  for (const why of whys) {
    const item = el('li');
    item.append(el('strong', undefined, `${roleLabel(why.role)}: `), why.text);
    if (why.technique !== undefined) {
      const line = el('span', 'frame-why-technique', `${t.whyTechnique} `);
      const link = el('a', 'family-link', pickText(why.technique.name, lang));
      link.href = hashFor('techniques', why.technique.id);
      line.append(link);
      item.append(' ', line);
    }
    list.append(item);
  }
  block.append(list);
  return block;
};

/** The questions, each opened by a tap, with the answer and where it comes from. */
export const questionsBlock = (classic: Classic, lang: Lang): HTMLElement | undefined => {
  const questions = questionViews(classic, lang);
  if (questions.length === 0) return undefined;
  const block = el('section', 'frame-questions');
  block.append(el('h2', undefined, t.questionsHeading));
  for (const q of questions) {
    const details = el('details', 'frame-question');
    details.append(
      el('summary', undefined, q.question),
      el('p', undefined, q.answer),
      el('p', 'note-quiet', q.source === undefined ? t.judgement : t.sourced(q.source)),
    );
    block.append(details);
  }
  return block;
};

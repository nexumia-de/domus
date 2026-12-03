// A technique page, #/techniques/<id>: the note as the steps show it (what to watch, why, level and
// sources), whether it is learned, and "Dishes that practise it" from the steps of every dish the
// one dish filter keeps (docs/behaviour.md#technique-pages). Nothing is stored here but the mark
// "learned", which is the one the note's "I know this" writes.
import { pickText } from '@culina/engine';
import type { Technique } from '@culina/engine';
import { currentDishFilter, isEmptyFilter } from '../browse/filter';
import { currentLang } from '../classics/lang';
import { withoutShoppingNow } from '../dishes/without-shopping';
import { learnedSkills, setLearned } from '../notebook';
import { hashFor } from '../router';
import { el } from '../shell/el';
import { strings } from '../strings';
import { practisingDishes } from '../techniques/dishes';
import { dishesPractising } from '../techniques/practising';
import { noteCard } from './classics/technique-note';
import { storeText } from './editor/store-text';

const t = strings.classics.techniques;
const c = strings.classics;

/** The line on whether it is learned, with the one button that changes it. */
const learnedBlock = (technique: Technique, name: string): HTMLElement => {
  const block = el('div', 'technique-learned');
  const line = el('p', 'note-quiet technique-state');
  const status = el('p', 'note-quiet');
  status.setAttribute('role', 'status');
  status.tabIndex = -1;
  const button = el('button', 'btn quiet technique-toggle');
  button.type = 'button';
  const draw = (): void => {
    const learned = learnedSkills().has(technique.id);
    line.textContent = learned ? t.learnedLine : t.notLearnedLine;
    button.textContent = learned ? c.teachAgain : c.iKnowThis;
    button.setAttribute(
      'aria-label',
      learned ? c.teachAgainLabel(name) : `${c.iKnowThis}: ${name}`,
    );
  };
  button.addEventListener('click', () => {
    const learned = !learnedSkills().has(technique.id);
    button.disabled = true;
    void setLearned(technique.id, learned).then((done) => {
      button.disabled = false;
      draw();
      status.textContent = !done.ok
        ? storeText(done.error.code)
        : learned
          ? c.learnedDone(name)
          : c.taughtAgain(name);
      status.focus();
    });
  });
  draw();
  block.append(line, button, status);
  return block;
};

/** "Dishes that practise it": one link per dish, or the sentence that none does. */
const dishesBlock = (technique: Technique): HTMLElement => {
  const section = el('section', 'technique-dishes');
  section.append(el('h2', undefined, t.dishesHeading));
  const filter = currentDishFilter();
  const staples = filter.noShopping === true ? withoutShoppingNow() : undefined;
  const all = practisingDishes();
  const found = dishesPractising(technique.id, all, filter, staples);
  if (!isEmptyFilter(filter)) section.append(el('p', 'note-quiet technique-filter', t.filterOn));
  if (found.length === 0) {
    const anyDish = all.some((d) => d.techniques.has(technique.id));
    const none = anyDish && !isEmptyFilter(filter) ? t.dishesNoneFiltered : t.dishesNone;
    section.append(el('p', 'note-quiet technique-none', none));
    return section;
  }
  const list = el('ul', 'rows technique-dish-list');
  list.setAttribute('aria-label', t.dishesLabel);
  for (const entry of found) {
    const link = el('a', 'row-link', entry.name);
    link.href = entry.href;
    const item = el('li');
    item.append(link);
    list.append(item);
  }
  section.append(list);
  return section;
};

export const techniquePage = (technique: Technique): HTMLElement => {
  const lang = currentLang();
  const name = pickText(technique.name, lang);
  const card = el('article', 'card technique-page');
  card.dataset.technique = technique.id;
  const back = el('a', 'family-link', t.backToList);
  back.href = hashFor('techniques');
  card.append(
    back,
    el('h1', undefined, name),
    el('h2', undefined, t.doesHeading),
    noteCard('technique', {
      text: pickText(technique.watch, lang),
      why: pickText(technique.why, lang),
      level: technique.level,
      sources: technique.sources,
    }),
    learnedBlock(technique, name),
    dishesBlock(technique),
  );
  return card;
};

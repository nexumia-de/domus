// The list of techniques, #/techniques: one link per technique with the number of dishes that
// practise it under the one dish filter and a mark when it is learned. It sits under Ratios.
import { pickText } from '@culina/engine';
import { currentDishFilter } from '../browse/filter';
import { currentLang } from '../classics/lang';
import { techniques } from '../classics/content';
import { withoutShoppingNow } from '../dishes/without-shopping';
import { learnedSkills } from '../notebook';
import { hashFor } from '../router';
import { el } from '../shell/el';
import { strings } from '../strings';
import { practisingDishes } from '../techniques/dishes';
import { practisingCounts } from '../techniques/practising';
import { filterLine } from './technique-page';
import { pageHead } from '../shell/page-head';

const t = strings.classics.techniques;

export const techniqueList = (note?: string): HTMLElement => {
  const lang = currentLang();
  const screen = el('section', 'screen technique-list');
  const filter = currentDishFilter();
  const staples = filter.noShopping === true ? withoutShoppingNow() : undefined;
  const counts = practisingCounts(practisingDishes(), filter, staples);
  const learned = learnedSkills();
  const named = techniques()
    .map((x) => ({ id: x.id, name: pickText(x.name, lang) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  const list = el('ul', 'rows');
  list.setAttribute('aria-label', t.listLabel);
  for (const { id, name } of named) {
    const link = el('a', 'row-link technique-row');
    link.href = hashFor('techniques', id);
    link.append(el('span', 'technique-name', name));
    link.append(el('span', 'note-quiet technique-count', t.dishCount(counts.get(id) ?? 0)));
    if (learned.has(id))
      link.append(el('span', 'note-quiet technique-learned-mark', t.learnedMark));
    const item = el('li');
    item.append(link);
    list.append(item);
  }
  pageHead({ title: t.title });
  if (note !== undefined) screen.append(el('p', 'note-quiet', note));
  screen.append(el('p', 'note-quiet', t.listIntro));
  screen.append(...filterLine(filter));
  screen.append(list);
  return screen;
};

// Today (docs/decisions/useful-first.md, route #/cook): the one screen for "what do I cook": today's
// ideas (./ideas.ts) with "I have … what can it become?" (./cooking-now.ts) right under the first of
// them, then the way to the stock and to the one list of every dish (Dishes, ./browse-screen.ts,
// #/browse). "Start from one ingredient" went into "What I have" (issue 228). The old addresses
// #/start and #/cook/use-up lead here (`cookRedirect` in ./redirect.ts, handed to the router in
// main.ts; #/start is no route and opens the default).
import { storeProblem } from '../../notebook';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { storeText } from '../editor/store-text';
import { staplesOffer } from '../stock/staples';
import { ideasSection } from './ideas';
import { pageHead } from '../../shell/page-head';

const t = strings.cook;

export const cookListScreen = (): HTMLElement => {
  const section = el('section', 'screen cook-screen cook-list-screen');
  pageHead({ title: t.title });
  // The first idea comes first: a cook opens the app to learn what to cook. Then the other way in.
  const have = el('a', 'btn cooking-entry');
  have.href = hashFor('cook', undefined, 'have');
  have.append(
    el('span', 'cooking-entry-name', t.iHaveEntry),
    el('span', 'muted cooking-entry-hint', t.iHaveHint),
  );
  const problem = storeProblem();
  if (problem !== undefined) section.append(el('p', 'note-quiet', storeText(problem)), have);
  else {
    const offer = staplesOffer();
    if (offer !== undefined) section.append(offer);
    // With no input; the one dish filter narrows them, so a change of it draws them again.
    section.append(ideasSection(have).element);
  }
  const all = el('a', 'btn quiet cook-all-dishes', t.allDishes);
  all.href = hashFor('browse');
  const stock = el('a', 'btn quiet cook-stock-link', t.tabStock);
  stock.href = hashFor('stock');
  const more = el('div', 'cook-more-row');
  more.append(all, stock);
  section.append(more);
  return section;
};

// Cook (docs/decisions/cook-screen.md): the one screen for "what do I cook". Today's ideas on top
// (./ideas.ts), then the one list of every
// dish, own and shipped, under the one filter, with "Only with what I have" and the order "Use up
// first" (../dish-list.ts); the way to the stock; and "Start from one ingredient", which opens
// #/cook/<id>/with (./cook-screen.ts). The old addresses #/start and #/cook/use-up lead here
// (`cookRedirect` in ./redirect.ts, handed to the router in main.ts; #/start is no route and opens
// the default).
import { listIngredients, storeProblem } from '../../notebook';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { notebookSource } from '../../cook/source';
import { dishList } from '../dish-list';
import { storeText } from '../editor/store-text';
import { staplesOffer } from '../stock/staples';
import { ideasSection } from './ideas';
import { startSection } from './start';
import { pageHead } from '../../shell/page-head';

const t = strings.cook;

export const cookListScreen = (): HTMLElement => {
  const section = el('section', 'screen cook-screen cook-list-screen');
  // The way to the stock on a line of its own, short, so that the first rows stay on a phone's
  // first screen.
  const stock = el('a', 'btn quiet cook-stock-link', t.tabStock);
  stock.href = hashFor('stock');
  const head = el('div', 'cook-title-row');
  head.append(stock);
  section.append(head);
  pageHead({ title: t.title });
  const now = el('a', 'btn cooking-entry');
  now.href = hashFor('cook', undefined, 'now');
  now.append(
    el('span', 'cooking-entry-name', strings.cooking.entry),
    el('span', 'muted cooking-entry-hint', strings.cooking.entryHint),
  );
  section.append(now);
  const problem = storeProblem();
  if (problem !== undefined) section.append(el('p', 'note-quiet', storeText(problem)));
  else {
    const offer = staplesOffer();
    if (offer !== undefined) section.append(offer);
  }
  // Today's ideas, with no input; the one dish filter narrows them, so a change of it draws them again.
  const ideas = problem === undefined ? ideasSection() : undefined;
  if (ideas !== undefined) section.append(ideas.element);
  section.append(
    dishList({
      screen: 'cook',
      listLabel: strings.browse.startListLabel,
      empty: [el('p', 'empty', strings.empty.dishes)],
      ...(ideas === undefined ? {} : { onFilterChange: ideas.redraw }),
    }),
  );
  if (problem === undefined) {
    const ticked = new Set(
      notebookSource()
        .stock.filter((s) => s.ref.kind === 'ingredient')
        .map((s) => s.ref.id),
    );
    section.append(startSection(listIngredients(), ticked, false));
  }
  return section;
};

// Dishes (docs/decisions/useful-first.md, route #/browse): the one list of every dish, own and
// shipped, under the one filter, with "Only with what I have" and the order "Use up first"
// (../dish-list.ts). It was the lower half of the former Cook screen (docs/decisions/cook-screen.md).
import { storeProblem } from '../../notebook';
import { el } from '../../shell/el';
import { pageHead } from '../../shell/page-head';
import { strings } from '../../strings';
import { dishList } from '../dish-list';
import { storeText } from '../editor/store-text';

export const browseScreen = (): HTMLElement => {
  const section = el('section', 'screen cook-screen cook-list-screen');
  pageHead({ title: strings.cook.listTitle });
  const problem = storeProblem();
  if (problem !== undefined) section.append(el('p', 'note-quiet', storeText(problem)));
  section.append(
    dishList({
      screen: 'cook',
      listLabel: strings.browse.startListLabel,
      empty: [el('p', 'empty', strings.empty.dishes)],
    }),
  );
  return section;
};

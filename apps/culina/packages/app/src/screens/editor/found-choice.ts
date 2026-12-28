// A row to choose from in a list of what the notebook has: the name shown, and beside it the name
// the search found when that is another one. Used by the editors' picker and by "Your staples".
import type { FoundItem, NotebookItem } from '../../shared/notebook-search';
import { el } from '../../shell/el';
import { altName } from './catalogue-section';

export const foundChoice = (
  item: FoundItem<NotebookItem>,
  onChoose: () => void,
  meta?: string,
): HTMLElement => {
  const choose = el('button', 'entry-row row-link picker-choice');
  choose.type = 'button';
  choose.append(el('span', 'entry-name', item.name));
  if (item.through !== undefined) choose.append(altName(item.through.name, item.through.lang));
  if (meta !== undefined) choose.append(el('span', 'entry-meta', meta));
  choose.addEventListener('click', onChoose);
  return choose;
};

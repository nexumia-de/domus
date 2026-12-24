// "Your notebook" under the search of "Your staples": the notebook's foods that are not in the list
// yet, by every name. The catalogue section below leaves out what the notebook has, so without this
// they could not be found (issue 307). Shown only for a search that finds one: the screen is about
// the list above, not about the whole notebook.
import { listIngredients } from '../../notebook';
import type { Shipped } from '../../shared/notebook-search';
import { el } from '../../shell/el';
import { candidates } from '../../stock/candidates';
import { strings } from '../../strings';
import { foundChoice } from '../editor/found-choice';

export interface StaplesNotebook {
  node: HTMLElement;
  /** Draws the rows for the current search text; the same ones stay, with their focus and a tap. */
  update(): void;
}

export const staplesNotebook = (
  query: () => string,
  /** Whether the list above has it already. */
  listed: (id: string) => boolean,
  onPick: (id: string) => void,
  shipped: Shipped,
): StaplesNotebook => {
  const node = el('section', 'staples-notebook');
  const rows = el('ul', 'rows picker-rows');
  node.append(el('h3', 'picker-heading', strings.stock.yourHeading), rows);
  node.hidden = true;
  let drawn = '[]';

  const update = (): void => {
    const text = query().trim();
    const found =
      text === ''
        ? []
        : candidates(listIngredients(), [], text, shipped).filter((c) => !listed(c.ref.id));
    const signature = JSON.stringify(found.map((c) => [c.ref.id, c.through]));
    if (signature === drawn) return;
    drawn = signature;
    node.hidden = found.length === 0;
    rows.replaceChildren(
      ...found.map((c) => {
        const row = el('li');
        row.append(foundChoice(c, () => onPick(c.ref.id)));
        return row;
      }),
    );
  };
  return { node, update };
};

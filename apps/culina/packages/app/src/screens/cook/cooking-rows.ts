// The list of "Cooking now": one row per ingredient with its band in words, what in the pan it goes
// with and the mark "Proven together"; a tap on a row puts it in the pan. The ranked rows come
// first, the ones the data cannot speak for after them under their own heading.
import type { CookingRow } from '../../cooking/view';
import { el } from '../../shell/el';
import { strings } from '../../strings';

const t = strings.cooking;

const rowItem = (row: CookingRow, banded: boolean, onAdd: (id: string) => void): HTMLElement => {
  const item = el('li', 'cooking-row-item');
  const button = el('button', 'entry-row row-link picker-choice cooking-row');
  button.type = 'button';
  button.dataset['id'] = row.ingredient;
  button.dataset['band'] = row.band;
  const head = el('span', 'cook-head');
  head.append(el('span', 'sr-only', `${t.addLead} `), el('span', 'entry-name', row.name));
  if (row.alias !== undefined)
    head.append(el('span', 'entry-meta', strings.cook.startFoundThrough(row.alias)));
  if (banded) head.append(el('span', 'entry-meta cooking-band', t.bands[row.band]));
  button.append(head);
  if (row.with.length > 0)
    button.append(el('span', 'entry-meta cooking-with', t.rowWith(row.with.join(', '))));
  if (row.proven.length > 0)
    button.append(
      el('span', 'entry-meta cooking-proven', `✓ ${t.rowProven(row.proven.join(', '))}`),
    );
  button.addEventListener('click', () => onAdd(row.ingredient));
  item.append(button);
  return item;
};

const list = (
  rows: readonly CookingRow[],
  banded: boolean,
  onAdd: (id: string) => void,
): HTMLElement => {
  const ul = el('ul', 'rows cooking-list');
  ul.setAttribute('aria-label', t.listLabel);
  ul.append(...rows.map((row) => rowItem(row, banded, onAdd)));
  return ul;
};

/**
 * The nodes of the first `count` rows. Banded: the ranked rows, then, under a heading, the rows
 * without data. Not banded (nothing in the pan, or nothing known of it): one plain list.
 */
export const rowNodes = (
  rows: readonly CookingRow[],
  count: number,
  banded: boolean,
  onAdd: (id: string) => void,
): HTMLElement[] => {
  const shown = rows.slice(0, count);
  if (!banded) return shown.length === 0 ? [] : [list(shown, false, onAdd)];
  const ranked = shown.filter((row) => row.band !== 'none');
  const none = shown.filter((row) => row.band === 'none');
  const out: HTMLElement[] = [];
  if (ranked.length > 0) out.push(list(ranked, true, onAdd));
  if (none.length > 0)
    out.push(
      el('h3', 'cooking-nodata-heading', t.noDataHeading),
      el('p', 'muted', t.noDataHint),
      list(none, true, onAdd),
    );
  return out;
};

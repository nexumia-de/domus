// The list of "Cooking now": one row per ingredient with its band in words, what in the pan it goes
// with, the mark "Proven together" and when it goes into the pan (issue 20); a tap on a row puts it
// in the pan. The ranked rows come first, the ones the data cannot speak for after them under their
// own heading.
import type { CookingRow } from '../../cooking/view';
import type { StageText } from '../../stage/view';
import { el } from '../../shell/el';
import { strings } from '../../strings';

const t = strings.cooking;

/** What a row needs besides its data: the tap, and the stage of an ingredient (undefined: none). */
export interface RowHandlers {
  onAdd(id: string): void;
  stageOf(id: string): StageText | undefined;
}

const rowItem = (row: CookingRow, banded: boolean, on: RowHandlers): HTMLElement => {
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
  // When it goes into the pan: the app's judgement, nothing where the table has no stage.
  const stage = on.stageOf(row.ingredient);
  if (stage !== undefined) {
    const line = el('span', 'entry-meta cooking-stage', stage.text);
    if (stage.note !== undefined) line.append(el('span', 'pairing-stage-note', stage.note));
    button.append(line);
  }
  button.addEventListener('click', () => on.onAdd(row.ingredient));
  item.append(button);
  return item;
};

const list = (rows: readonly CookingRow[], banded: boolean, on: RowHandlers): HTMLElement => {
  const ul = el('ul', 'rows cooking-list');
  ul.setAttribute('aria-label', t.listLabel);
  ul.append(...rows.map((row) => rowItem(row, banded, on)));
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
  on: RowHandlers,
): HTMLElement[] => {
  const shown = rows.slice(0, count);
  if (!banded) return shown.length === 0 ? [] : [list(shown, false, on)];
  const ranked = shown.filter((row) => row.band !== 'none');
  const none = shown.filter((row) => row.band === 'none');
  const out: HTMLElement[] = [];
  if (ranked.length > 0) out.push(list(ranked, true, on));
  if (none.length > 0)
    out.push(
      el('h3', 'cooking-nodata-heading', t.noDataHeading),
      el('p', 'muted', t.noDataHint),
      list(none, true, on),
    );
  return out;
};

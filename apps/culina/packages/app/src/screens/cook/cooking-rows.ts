// The list of "Cooking now": one row per ingredient with what in the pan it goes with and when it
// goes into the pan (issue 20); a tap on a row puts it in the pan. Banded, the rows stand in
// sections (strong fit, good fit, might work, everything else), each showing a few and a "More".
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

const rowItem = (row: CookingRow, on: RowHandlers): HTMLElement => {
  const item = el('li', 'cooking-row-item');
  const button = el('button', 'entry-row row-link picker-choice cooking-row');
  button.type = 'button';
  button.dataset['id'] = row.ingredient;
  button.dataset['band'] = row.band;
  const head = el('span', 'cook-head');
  head.append(el('span', 'sr-only', `${t.addLead} `), el('span', 'entry-name', row.name));
  if (row.alias !== undefined)
    head.append(el('span', 'entry-meta', strings.cook.startFoundThrough(row.alias)));
  button.append(head);
  // What cooks combine it with, else what shares flavour with it.
  if (row.proven.length > 0)
    button.append(el('span', 'entry-meta cooking-proven', t.rowProven(row.proven.join(', '))));
  else if (row.with.length > 0)
    button.append(el('span', 'entry-meta cooking-with', t.rowWith(row.with.join(', '))));
  // When it goes into the pan: nothing where the table has no stage.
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

/** The sections of a banded list, in order; `little` and `none` stand together. */
export const SECTIONS = ['strong', 'some', 'maybe', 'rest'] as const;
export type Section = (typeof SECTIONS)[number];

/** The section a band stands in. */
export const sectionOf = (band: CookingRow['band']): Section =>
  band === 'little' || band === 'none' ? 'rest' : band;

/** How many rows a section shows at first, and adds with each "More". */
export const SECTION_ROWS = 8;
export const SECTION_MORE = 40;

const list = (rows: readonly CookingRow[], on: RowHandlers): HTMLElement => {
  const ul = el('ul', 'rows cooking-list');
  ul.setAttribute('aria-label', t.listLabel);
  ul.append(...rows.map((row) => rowItem(row, on)));
  return ul;
};

/** What the screen asks of the list besides the rows. */
export interface ListOptions extends RowHandlers {
  /** How many rows each section shows now. */
  shown: Readonly<Record<Section, number>>;
  onMore(section: Section): void;
}

/**
 * The nodes of the list. Not banded (nothing in the pan, or nothing known of it): one plain list of
 * the first `plain` rows. Banded: a heading, the first rows and a "More" for each section.
 */
export const rowNodes = (
  rows: readonly CookingRow[],
  plain: number,
  banded: boolean,
  on: ListOptions,
): HTMLElement[] => {
  if (!banded) return rows.length === 0 ? [] : [list(rows.slice(0, plain), on)];
  const out: HTMLElement[] = [];
  for (const section of SECTIONS) {
    const own = rows.filter((row) => sectionOf(row.band) === section);
    if (own.length === 0) continue;
    const count = on.shown[section];
    out.push(
      el('h3', 'cooking-section-heading', t.sections[section]),
      list(own.slice(0, count), on),
    );
    if (own.length > count) {
      const more = el(
        'button',
        'btn quiet cooking-more',
        t.more(Math.min(SECTION_MORE, own.length - count)),
      );
      more.type = 'button';
      more.dataset['section'] = section;
      more.addEventListener('click', () => on.onMore(section));
      out.push(more);
    }
  }
  return out;
};

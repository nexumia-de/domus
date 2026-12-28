// The list pane of two parts of Mine, My dishes and Components: the favourites (My dishes only), the
// user's own and then the shipped ones (Components only) in one plain list (shared/notebook-rows.ts),
// a group with a heading each, the search, and where there are shipped ones a choice of origin (Mine,
// Shipped, the values of the dish filter's origin). While the notebook has none of its own, its group
// says so and offers the example data. No dish filter and no finder: those are on Dishes and Today.
import type { Origin } from '../browse/entry';
import { notebookGroups, type NotebookRow } from '../shared/notebook-rows';
import { filterByName } from '../shared/search';
import { el } from '../shell/el';
import { strings } from '../strings';
import { select } from './dish-filter';
import { paneGuidance, paneHead, type ListText, type PaneOptions } from './entry-list';
import { nextId } from './fields';

/** The search text and the origin choice, kept while the page is open. */
export interface NotebookListState {
  query: string;
  origin?: Origin;
}

export interface NotebookListText extends ListText {
  /** The first choice of the origin select: "All components", "All dishes". */
  originAny: string;
}

export interface NotebookListRows {
  rows: readonly NotebookRow[];
  /** A group of its own above the others; not shown while it is empty. */
  favourites?: readonly NotebookRow[];
}

/** Called when a row is tapped, before it opens: My dishes notes its list for the way back. */
export type OnOpen = (row: NotebookRow) => void;

type Current = Pick<PaneOptions, 'current' | 'currentOrigin'>;

const row = (entry: NotebookRow, open: Current, onOpen?: OnOpen): HTMLElement => {
  const item = el('li');
  const a = el('a', `entry-row row-link notebook-row notebook-row-${entry.origin}`);
  a.href = entry.href;
  if (onOpen !== undefined) a.addEventListener('click', () => onOpen(entry));
  if (entry.id === open.current && (open.currentOrigin ?? entry.origin) === entry.origin)
    a.setAttribute('aria-current', 'page');
  a.append(el('span', 'entry-name', entry.name));
  if (entry.meta !== '') a.append(el('span', 'entry-meta', entry.meta));
  item.append(a);
  return item;
};

const rowList = (
  rows: readonly NotebookRow[],
  label: string,
  open: Current,
  onOpen?: OnOpen,
): HTMLElement => {
  const list = el('ul', 'rows');
  list.setAttribute('aria-label', label);
  list.append(...rows.map((r) => row(r, open, onOpen)));
  return list;
};

/**
 * @param className - The pane's own class (`components-pane`, `dishes-pane`).
 * @param read - The rows, read now and on every `redraw`.
 * @param onOpen - Called when a row is tapped.
 * @returns The pane, and the way to draw its rows again with what `read` then gives.
 */
export const notebookList = (
  className: string,
  read: () => NotebookListRows,
  state: NotebookListState,
  text: NotebookListText,
  options: PaneOptions,
  onOpen?: OnOpen,
): { pane: HTMLElement; redraw: () => void } => {
  let { rows, favourites = [] } = read();
  const pane = el('section', `entry-list split-list ${className}`);
  paneHead(pane, text, options);
  const anyShipped = rows.some((r) => r.origin === 'shipped');
  const t = strings.notebook;

  const search = el('input', 'field');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.id = nextId('search');
  search.value = state.query;
  const label = el('label', 'field-label', text.searchLabel);
  label.htmlFor = search.id;
  const wrap = el('div', 'field-wrap');
  wrap.append(label, search);
  const controls = el('div', 'notebook-filters');
  controls.append(wrap);

  const groups = el('div', 'groups');
  const draw = (): void => {
    const shown = notebookGroups(rows, state.origin, state.query);
    const top = filterByName(favourites, state.query);
    const ownTotal = rows.filter((r) => r.origin === 'own').length;
    // One group alone needs no heading; the favourites always say what they are.
    const headings = shown.own !== undefined && (shown.shipped !== undefined || top.length > 0);
    const parts: Node[] = [];
    const heading = (words: string): void => {
      if (headings) parts.push(el('h2', 'notebook-group-heading', words));
    };
    let listed = false;
    if (top.length > 0) {
      parts.push(
        el('h2', 'notebook-group-heading', t.groupFavourites),
        rowList(top, t.groupFavourites, options, onOpen),
      );
      listed = true;
    }
    if (shown.own !== undefined) {
      if (ownTotal === 0) {
        heading(t.groupOwn);
        parts.push(el('p', 'empty', text.emptyNotebook), ...(options.emptyActions ?? []));
        listed = true;
      } else if (shown.own.length > 0) {
        heading(t.groupOwn);
        parts.push(rowList(shown.own, t.groupOwn, options, onOpen));
        listed = true;
      }
    }
    if (shown.shipped !== undefined && shown.shipped.length > 0) {
      heading(t.groupShipped);
      parts.push(rowList(shown.shipped, t.groupShipped, options, onOpen));
      listed = true;
    }
    if (!listed) parts.push(el('p', 'empty', text.empty));
    groups.replaceChildren(...parts);
  };

  if (anyShipped) {
    const b = strings.browse;
    controls.append(
      select(
        'notebook-filter-origin',
        b.originLabel,
        text.originAny,
        (['own', 'shipped'] as const).map((o) => ({ value: o, label: b.originChoice[o] })),
        state.origin,
        (value) => {
          if (value === 'own' || value === 'shipped') state.origin = value;
          else delete state.origin;
          draw();
        },
      ),
    );
  }
  search.addEventListener('input', () => {
    state.query = search.value;
    draw();
  });
  draw();
  pane.append(controls, groups, paneGuidance(text));
  const redraw = (): void => {
    ({ rows, favourites = [] } = read());
    draw();
  };
  return { pane, redraw };
};

// The list of "What I have" and "Cooking now": one row per ingredient with what in the pan it goes with and when it
// goes into the pan (issue 20); a tap on a row ticks it. Ranked, the rows stand in groups by role
// (issue 210: another vegetable, a protein …), each a fold, or all in one list by fit (strong fit,
// good fit, might work, everything else); each part shows a few and a "More"
// (src/cooking/role-groups.ts). What a search found is one list, the food itself first.
import { fitWord, partHeading, partsOf, type ListPart } from '../../cooking/role-groups';
import { SECTION_MORE } from '../../cooking/sections';
import type { phaseWords } from '../../cooking/words';
import type { CookingRow } from '../../cooking/view';
import type { StageText } from '../../stage/view';
import { el } from '../../shell/el';
import type { IngredientRecord } from '../../records';
import { strings } from '../../strings';
import { keepFocusAs } from '../editor/form-bits';
import { fold } from '../fold';

const t = strings.cooking;

/** What a row needs besides its data: the tap, and the stage of an ingredient (undefined: none). */
export interface RowHandlers {
  /** The texts of the phase. */
  words: ReturnType<typeof phaseWords>;
  onAdd(id: string): void;
  stageOf(id: string): StageText | undefined;
}

/** `fit`: the row says its fit itself, as no heading does. */
const rowItem = (row: CookingRow, on: RowHandlers, fit: boolean): HTMLElement => {
  const item = el('li', 'cooking-row-item');
  const button = el('button', 'entry-row row-link picker-choice cooking-row');
  button.type = 'button';
  button.dataset['id'] = row.ingredient;
  button.dataset['band'] = row.band;
  keepFocusAs(button, `row-${row.ingredient}`);
  const head = el('span', 'cook-head');
  head.append(el('span', 'sr-only', `${on.words.addLead} `), el('span', 'entry-name', row.name));
  if (row.alias !== undefined)
    head.append(el('span', 'entry-meta', strings.cook.startFoundThrough(row.alias)));
  button.append(head);
  // What cooks combine it with, else what shares flavour with it.
  const reason =
    row.proven.length > 0
      ? el('span', 'entry-meta cooking-proven', t.rowProven(row.proven.join(', ')))
      : row.with.length > 0
        ? el('span', 'entry-meta cooking-with', t.rowWith(row.with.join(', ')))
        : undefined;
  const word = fit ? fitWord(row, t) : undefined;
  if (word !== undefined && reason !== undefined)
    reason.prepend(el('span', 'cooking-band', word), ' · ');
  if (reason !== undefined) button.append(reason);
  // When it goes into the pan: nothing where the table has no stage.
  const stage = on.stageOf(row.ingredient);
  if (stage !== undefined) {
    const line = el('span', 'entry-meta cooking-stage', stage.text);
    if (stage.note !== undefined) line.append(el('span', 'pairing-stage-note', stage.note));
    button.append(line);
  }
  button.addEventListener('click', () => on.onAdd(row.ingredient));
  // Enter held down on "Show more" repeats on the row that gets the focus: it must not tick it.
  button.addEventListener('keydown', (e) => {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  });
  item.append(button);
  return item;
};

const list = (rows: readonly CookingRow[], on: RowHandlers, fit = false): HTMLElement => {
  const ul = el('ul', 'rows cooking-list');
  ul.setAttribute('aria-label', on.words.listLabel);
  ul.append(...rows.map((row) => rowItem(row, on, fit)));
  return ul;
};

const lastIn = (ul: Element | null): string | undefined =>
  ul?.querySelector<HTMLElement>('li:last-child .cooking-row')?.dataset['id'];

/**
 * "Show 40 more" under a list. Pressed with the focus on it, the focus goes to the first row that was
 * added, which stands where the button was; the button itself is now far below (issue 288). A redraw
 * by a late answer leaves the focus on it (`key` tells the lists apart).
 */
export const moreButton = (n: number, key: string, onMore: () => void): HTMLButtonElement => {
  const more = el('button', 'btn quiet cooking-more', t.more(n));
  more.type = 'button';
  keepFocusAs(more, `more-${key}`);
  more.addEventListener('click', () => {
    const last = document.activeElement === more ? lastIn(more.previousElementSibling) : undefined;
    onMore();
    if (last === undefined) return;
    const added = document
      .querySelector(`.cooking-row[data-id="${last}"]`)
      ?.closest('li')
      ?.nextElementSibling?.querySelector('button');
    added?.focus({ preventScroll: true });
    // A row is taller than the button: at the lower edge the page moves by what is cut off.
    added?.scrollIntoView({ block: 'nearest' });
  });
  return more;
};

/** What the screen asks of the list besides the rows. */
export interface ListOptions extends RowHandlers {
  /** All in one list by fit, instead of grouped by role. */
  oneList: boolean;
  recordOf(id: string): IngredientRecord | undefined;
  /** How many rows each part shows now. */
  shown: Readonly<Record<ListPart, number>>;
  onMore(part: ListPart): void;
  /** The groups by role that are folded. */
  closed: ReadonlySet<ListPart>;
  onFold(part: ListPart, open: boolean): void;
}

/** The nodes of what a search found: one plain list of the first `count` rows. */
export const foundNodes = (
  rows: readonly CookingRow[],
  count: number,
  on: RowHandlers,
): HTMLElement[] => (rows.length === 0 ? [] : [list(rows.slice(0, count), on)]);

/** The nodes of the ranked list: a heading (by role a fold), the first rows and a "More" for each part. */
export const rankedNodes = (rows: readonly CookingRow[], on: ListOptions): HTMLElement[] =>
  partsOf(rows, on.oneList, on.recordOf).flatMap(({ part, rows: own }) => {
    const heading = partHeading(part, on.oneList, strings);
    const count = on.shown[part];
    const items = list(own.slice(0, count), on, !on.oneList);
    items.setAttribute('aria-label', heading);
    const nodes = [items];
    if (own.length > count) {
      const more = moreButton(Math.min(SECTION_MORE, own.length - count), part, () =>
        on.onMore(part),
      );
      more.dataset['section'] = part;
      nodes.push(more);
    }
    if (on.oneList) return [el('h3', 'cooking-section-heading', heading), ...nodes];
    const group = fold('cooking-group', heading, !on.closed.has(part), (open) =>
      on.onFold(part, open),
    );
    group.element.dataset['part'] = part;
    keepFocusAs(group.summary, `group-${part}`);
    group.setChoices(t.groupCount(own.length));
    group.body.append(...nodes);
    return [group.element];
  });

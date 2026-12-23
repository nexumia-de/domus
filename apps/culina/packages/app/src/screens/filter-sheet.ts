// The sheet of the list of Dishes (docs/design.md#cooks-list): a modal <dialog> with a title and a
// close button, the controls the caller puts into `body`, and at its foot "Show all" (while a
// choice is active) and "Show <n> dishes", which closes it over the list. The list behind it is
// drawn again on every change, so closing applies nothing: it only uncovers. Escape, the cross and
// a tap beside the sheet close it too; the browser gives the focus back to the button that opened it.
import { icon } from '../icons/icons';
import { el } from '../shell/el';
import { strings } from '../strings';
import { nextId } from './fields';

export interface FilterSheet {
  /** The dialog, closed; it goes where the list goes, so leaving the page drops it. */
  element: HTMLDialogElement;
  /** Where the caller puts the controls. */
  body: HTMLElement;
  open(): void;
  close(): void;
  /** The number the last button names, and whether "Show all" is offered. */
  update(shown: number, active: boolean): void;
}

export const filterSheet = (onShowAll: () => void): FilterSheet => {
  const t = strings.browse;
  const dialog = el('dialog', 'filter-sheet');
  const heading = el('h2', 'filter-sheet-title', t.sheetTitle);
  heading.id = nextId('filter-sheet');
  dialog.setAttribute('aria-labelledby', heading.id);
  const cross = el('button', 'btn quiet icon-btn filter-sheet-close');
  cross.type = 'button';
  cross.setAttribute('aria-label', t.sheetClose);
  cross.title = t.sheetClose;
  cross.append(icon('close'));
  const head = el('div', 'filter-sheet-head');
  head.append(heading, cross);
  const body = el('div', 'filter-sheet-body');
  const all = el('button', 'btn quiet filter-sheet-all', t.reset);
  all.type = 'button';
  const show = el('button', 'btn primary filter-sheet-show');
  show.type = 'button';
  const foot = el('div', 'filter-sheet-foot');
  foot.append(all, show);
  dialog.append(head, body, foot);

  const close = (): void => {
    if (dialog.open) dialog.close();
  };
  cross.addEventListener('click', close);
  show.addEventListener('click', close);
  all.addEventListener('click', () => {
    onShowAll();
    // The button is hidden with nothing left to clear; the focus stays in the sheet.
    show.focus();
  });
  // A tap on the backdrop reaches the dialog itself, never one of its children.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  return {
    element: dialog,
    body,
    open: () => {
      if (!dialog.open) dialog.showModal();
    },
    close,
    update: (shown, active) => {
      show.textContent = t.showDishes(shown);
      all.hidden = !active;
    },
  };
};

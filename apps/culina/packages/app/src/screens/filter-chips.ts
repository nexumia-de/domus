// The active choices of Cook's list as chips under its search row (docs/design.md#cooks-list): one
// button each, its name and a cross; a tap drops that choice. The look is that of the pan's chips
// in "Cooking now". The list is hidden while nothing is chosen.
import { el } from '../shell/el';
import { strings } from '../strings';

export interface Chip {
  label: string;
  /** A class the e2e checks find the chip by. */
  kind: string;
  remove(): void;
}

/**
 * Draws `chips` into `list` (a `ul`). The chip that had focus hands it to the one now in its place,
 * or to `fallback` (the filter button) when none is left.
 */
export const drawChips = (
  list: HTMLElement,
  chips: readonly Chip[],
  fallback: HTMLElement,
): void => {
  const had = [...list.querySelectorAll('button')].indexOf(
    document.activeElement as HTMLButtonElement,
  );
  list.replaceChildren(
    ...chips.map((chip) => {
      const item = el('li');
      const button = el('button', `btn quiet filter-chip filter-chip-${chip.kind}`);
      button.type = 'button';
      // Its name is "Remove …", read from its content, not from an aria-label, so that the chip is
      // not taken for the control of the same name in the sheet.
      const name = el('span', 'filter-chip-name', chip.label);
      const cross = el('span', 'filter-chip-cross', '×');
      name.setAttribute('aria-hidden', 'true');
      cross.setAttribute('aria-hidden', 'true');
      button.append(el('span', 'sr-only', strings.browse.removeChoice(chip.label)), name, cross);
      button.addEventListener('click', () => chip.remove());
      item.append(button);
      return item;
    }),
  );
  list.hidden = chips.length === 0;
  if (had < 0) return;
  const buttons = list.querySelectorAll('button');
  (buttons[Math.min(had, buttons.length - 1)] ?? fallback).focus();
};

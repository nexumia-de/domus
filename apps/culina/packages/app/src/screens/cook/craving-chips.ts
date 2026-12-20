// The craving chips of Today: one row that scrolls sideways inside itself (the page does not), each
// chip a toggle (aria-pressed). The cravings are session state of the screen; "Without meat" is
// the one kept setting of the dish filter (browse/filter.ts) and is shown here as a chip as well. Only cravings some dish fits are offered.
import { currentDishFilter, keepDishFilter } from '../../browse/filter';
import { el } from '../../shell/el';
import { strings } from '../../strings';

const t = strings.cook;

export interface CravingChips {
  element: HTMLElement;
  /** Draws the chips again (the offer or the kept setting changed). */
  update: (offered: readonly string[], chosen: ReadonlySet<string>) => void;
}

/**
 * @param onToggle - A cravings chip was tapped (its id); the caller keeps the state and draws.
 * @param onMeatFree - The kept setting changed; the caller draws.
 */
export const cravingChips = (
  onToggle: (id: string) => void,
  onMeatFree: () => void,
): CravingChips => {
  const row = el('ul', 'craving-chips');
  row.setAttribute('aria-label', t.cravingsLabel);
  const chip = (id: string, on: boolean, tap: () => void): HTMLElement => {
    const item = el('li');
    const b = el('button', 'btn quiet craving-chip', t.cravingNames[id] ?? id);
    b.type = 'button';
    b.dataset.craving = id;
    b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', tap);
    item.append(b);
    return item;
  };
  const update: CravingChips['update'] = (offered, chosen) => {
    const meat = currentDishFilter().meatFree === true;
    const focused = row.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset['craving']
      : undefined;
    row.replaceChildren(
      ...offered.map((id) => chip(id, chosen.has(id), () => onToggle(id))),
      chip('meatFree', meat, () => {
        const f = currentDishFilter();
        const next = { ...f };
        if (f.meatFree === true) delete next.meatFree;
        else next.meatFree = true;
        keepDishFilter(next);
        onMeatFree();
      }),
    );
    if (focused !== undefined)
      row.querySelector<HTMLElement>(`[data-craving="${focused}"]`)?.focus();
  };
  return { element: row, update };
};

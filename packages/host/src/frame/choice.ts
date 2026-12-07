// A choice of a few (two to four short words): segmented buttons, one pressed (design D2). Beyond
// four or for long labels an app uses radio rows; a select only from five.
import { el } from './dom';

export interface ChoiceOption<V extends string> {
  value: V;
  label: string;
}

export interface SegmentedOptions<V extends string> {
  /** Names the label's id and each button's focus key (`data-focus="<name>-<value>"`). */
  name: string;
  label: string;
  options: readonly ChoiceOption<V>[];
  current: V;
  /** Runs after the pressed button changed; the app keeps and applies the value. */
  pick: (value: V) => void;
  /** A line under the buttons, tied to the group by `aria-describedby`. */
  hint?: string;
}

/**
 * A labelled group of toggle buttons (`aria-pressed`). A tap marks the button at once, so an app
 * that does not redraw shows the choice too; an app that redraws gets the same look from `current`.
 * A tap on the button already pressed does nothing.
 */
export function segmented<V extends string>(options: SegmentedOptions<V>): HTMLElement {
  const { name, label, current, pick, hint } = options;
  const labelId = `fr-choice-${name}`;
  const hintId = hint === undefined ? undefined : `${labelId}-hint`;
  const buttons = options.options.map((option) =>
    el(
      'button',
      {
        type: 'button',
        'aria-pressed': String(option.value === current),
        'data-focus': `${name}-${option.value}`,
        'data-value': option.value,
      },
      option.label,
    ),
  );
  for (const [index, button] of buttons.entries()) {
    const option = options.options[index];
    if (option === undefined) continue;
    button.addEventListener('click', () => {
      // A tap on the pressed button changes nothing: no `pick`, so a language is not kept again
      // and the page not reloaded (a select or a radio fires no change there either).
      if (button.getAttribute('aria-pressed') === 'true') return;
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      pick(option.value);
    });
  }
  return el(
    'div',
    { class: 'fr-field' },
    el('span', { class: 'fr-label', id: labelId }, label),
    el(
      'div',
      {
        class: 'fr-segmented',
        role: 'group',
        'aria-labelledby': labelId,
        'aria-describedby': hintId,
      },
      ...buttons,
    ),
    hint === undefined ? null : el('span', { class: 'fr-hint', id: hintId }, hint),
  );
}

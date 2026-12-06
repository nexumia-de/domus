// The pan of "Cooking now": a chip per ingredient, each one to take out again, "Start over" and
// "Save as dish". The chips come in the order the cook adds them (the add-stage table, issue 20);
// under them is the place for "What it may still need" (issue 21).
import { el } from '../../shell/el';
import { strings } from '../../strings';

const t = strings.cooking;

export interface PanLine {
  id: string;
  name: string;
}

export interface PanSection {
  node: HTMLElement;
  /** The place for "What it may still need". */
  needs: HTMLElement;
  /** Draws the chips, `lines` in the order they go into the pan. */
  draw(lines: readonly PanLine[]): void;
  /** Moves the focus to the heading, where a tap on a list row took it from. */
  focusHeading(): void;
}

export const panSection = (handlers: {
  onRemove(id: string): void;
  onStartOver(): void;
  onSave(): void;
}): PanSection => {
  const node = el('section', 'cooking-pan');
  const heading = el('h2', 'cooking-pan-heading', t.panHeading);
  heading.tabIndex = -1;
  const chips = el('ul', 'cooking-chips');
  chips.setAttribute('aria-label', t.panListLabel);
  const empty = el('p', 'muted cooking-pan-empty', t.panEmpty);
  const startOver = el('button', 'btn quiet cooking-start-over', t.startOver);
  startOver.type = 'button';
  startOver.addEventListener('click', handlers.onStartOver);
  const save = el('button', 'btn primary cooking-save', t.saveAsDish);
  save.type = 'button';
  save.addEventListener('click', handlers.onSave);
  const actions = el('div', 'cooking-pan-actions');
  actions.append(save, startOver);
  const order = el('p', 'muted cooking-pan-order', t.panOrder);
  const needs = el('div', 'cooking-slot cooking-needs');
  node.append(heading, chips, order, empty, actions, needs);

  return {
    node,
    needs,
    draw(lines) {
      chips.replaceChildren(
        ...lines.map((line) => {
          const item = el('li');
          const chip = el('button', 'btn quiet cooking-chip');
          chip.type = 'button';
          chip.dataset['id'] = line.id;
          chip.setAttribute('aria-label', t.remove(line.name));
          chip.append(el('span', 'cooking-chip-name', line.name));
          const cross = el('span', 'cooking-chip-cross', '×');
          cross.setAttribute('aria-hidden', 'true');
          chip.append(cross);
          chip.addEventListener('click', () => handlers.onRemove(line.id));
          item.append(chip);
          return item;
        }),
      );
      chips.hidden = lines.length === 0;
      order.hidden = lines.length < 2;
      empty.hidden = lines.length > 0;
      actions.hidden = lines.length === 0;
    },
    focusHeading: () => heading.focus({ preventScroll: true }),
  };
};

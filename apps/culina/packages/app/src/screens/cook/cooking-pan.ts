// The pan of "Cooking now": a chip per ingredient, each one to take out again, "Start over" and
// "Save as dish". Two empty places under it are kept for "When to add" (issue 20) and "What the
// pan still needs" (issue 21); they stay empty, and invisible, until those exist.
import { el } from '../../shell/el';
import { strings } from '../../strings';

const t = strings.cooking;

export interface PanLine {
  id: string;
  name: string;
}

export interface PanSection {
  node: HTMLElement;
  /** The place for "What the pan still needs"; empty until issue 21. */
  needs: HTMLElement;
  /** The place for "When to add"; empty until issue 20. */
  when: HTMLElement;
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
  const needs = el('div', 'cooking-slot cooking-needs');
  const when = el('div', 'cooking-slot cooking-when');
  node.append(heading, chips, empty, actions, needs, when);

  return {
    node,
    needs,
    when,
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
      empty.hidden = lines.length > 0;
      actions.hidden = lines.length === 0;
    },
    focusHeading: () => heading.focus({ preventScroll: true }),
  };
};

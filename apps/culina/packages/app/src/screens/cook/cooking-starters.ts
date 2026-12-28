// The foods offered in "What I have" before anything is ticked (src/cooking/starters.ts): a button
// each, a tap ticks it. They stay while the cook picks among them and go once something was
// ticked another way, so what the ticked foods can become stands on the first screen.
import type { StarterChoice } from '../../cooking/starters';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { keepFocusAs } from '../editor/form-bits';

const t = strings.cooking;

export interface StarterSection {
  node: HTMLElement;
  /** Draws the foods left to offer; none hides the section. */
  draw(choices: readonly StarterChoice[]): void;
}

export const starterSection = (onAdd: (id: string) => void): StarterSection => {
  const node = el('section', 'cooking-starters');
  const list = el('ul', 'cooking-chips cooking-starter-list');
  list.setAttribute('aria-label', t.startersHeading);
  node.append(el('h2', 'cooking-starters-heading', t.startersHeading), list);
  return {
    node,
    draw(choices) {
      node.hidden = choices.length === 0;
      list.replaceChildren(
        ...choices.map(({ id, name }) => {
          const item = el('li');
          const button = el('button', 'btn quiet cooking-starter');
          button.type = 'button';
          button.dataset['id'] = id;
          keepFocusAs(button, `starter-${id}`);
          button.append(el('span', 'sr-only', `${t.have.addLead} `), name);
          button.addEventListener('click', () => onAdd(id));
          item.append(button);
          return item;
        }),
      );
    },
  };
};

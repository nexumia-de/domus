// "This can become" on Cooking now: the dishes that use what is in the pan, the first block of the
// result (the choice of dishes is ./can-become.ts, the rule src/dishes/become.ts).
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { becomeNow } from './can-become';

/** The heading and the list of dishes for the pan's ingredients; nothing when no dish uses them. */
export const becomeBlock = (pan: readonly string[]): HTMLElement[] => {
  const dishes = becomeNow(pan);
  if (dishes.length === 0) return [];
  const list = el('ul', 'rows cooking-become-list');
  list.setAttribute('aria-label', strings.cook.becomeHeading);
  for (const { entry } of dishes) {
    const item = el('li');
    const a = el('a', 'entry-row row-link become-row');
    a.href = entry.href;
    a.append(el('span', 'entry-name', entry.name));
    item.append(a);
    list.append(item);
  }
  return [el('h2', 'cooking-become-heading', strings.cook.becomeHeading), list];
};

// "What it can become" of what is ticked: from one ingredient on, up to five dishes with what
// of the pan each uses and what it lacks; one quiet line when none (the choice is ./can-become.ts,
// the rule src/dishes/pan-dishes.ts). A tap on a frame offered with another filling chooses that
// filling first, as the frame's page would (kept while the app is open, never stored). Asked again
// only when the pan changes (the search redraws the list under it on every key), and worked out in
// slices (src/dishes/in-slices.ts) after the tap is drawn: one pass takes about two seconds on a
// slow phone, which would otherwise hold the tapped chip and every key until it ends. Until then the
// rows of the pan before stay and the section says it is busy.
import { inSlices } from '../../dishes/in-slices';
import { lacksLine } from '../../dishes/lacks-line';
import type { PanDish } from '../../dishes/pan-dishes';
import { applyFillings } from '../../dishes/without-shopping';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { keepFocusAs } from '../editor/form-bits';
import { becomeSteps } from './can-become';

/** The least ticked ingredients for the section: one, since it took in "Start from one ingredient" (issue 228). */
export const BECOME_FROM = 1;

const t = strings.cook;

/** True when the pan holds enough for the section. */
export const becomeShown = (pan: readonly string[]): boolean => pan.length >= BECOME_FROM;

/** @param one - One ingredient is ticked: every dish uses it, so no row says so. */
const row = (dish: PanDish, nameOf: (id: string) => string, one: boolean): HTMLElement => {
  const item = el('li');
  const a = el('a', 'entry-row row-link become-row');
  a.href = dish.entry.href;
  keepFocusAs(a, `dish-${dish.entry.id}`);
  a.append(el('span', 'entry-name', dish.entry.name));
  if (!one) a.append(el('span', 'entry-meta', t.becomeUses(dish.uses.map(nameOf).join(', '))));
  const lacks = lacksLine(dish);
  if (lacks !== undefined) a.append(el('span', 'entry-meta', lacks));
  const { filling } = dish;
  if (filling !== undefined)
    a.addEventListener('click', () => applyFillings(new Map([[dish.entry.id, filling]])));
  item.append(a);
  return item;
};

export interface BecomeSection {
  /** The heading and the list, the quiet line, or nothing. */
  nodes(): HTMLElement[];
  /** True while the dishes of the pan are being worked out. */
  busy(): boolean;
  /** Asks again when the pan is not the one asked last; the answer comes later (`drawn`). */
  refresh(pan: readonly string[]): void;
}

const draw = (
  dishes: readonly PanDish[],
  nameOf: (id: string) => string,
  ticked: number,
): HTMLElement[] => {
  if (dishes.length === 0) return [el('p', 'muted cooking-become-none', t.becomeNone(ticked))];
  const list = el('ul', 'rows cooking-become-list');
  list.setAttribute('aria-label', t.becomeHeading);
  list.append(...dishes.map((d) => row(d, nameOf, ticked === 1)));
  return [el('h2', 'cooking-become-heading', t.becomeHeading), list];
};

/** @param drawn - Runs when the answer for the pan asked last is in, to draw it. */
export const becomeSection = (nameOf: (id: string) => string, drawn: () => void): BecomeSection => {
  let asked: string | undefined;
  let shown: HTMLElement[] = [];
  const work = inSlices<PanDish[]>({
    later: (next) => void setTimeout(next, 0),
    clock: () => performance.now(),
  });
  return {
    nodes: () => shown,
    busy: work.busy,
    refresh(pan) {
      const key = pan.join('\u0000');
      if (key === asked) return;
      asked = key;
      if (!becomeShown(pan)) {
        shown = [];
        work.drop();
        return;
      }
      work.start(
        becomeSteps(pan),
        (dishes) => {
          shown = draw(dishes, nameOf, pan.length);
          drawn();
        },
        () => {
          // No section rather than a busy one for good; the same pan is asked again next time.
          shown = [];
          asked = undefined;
          drawn();
        },
      );
    },
  };
};

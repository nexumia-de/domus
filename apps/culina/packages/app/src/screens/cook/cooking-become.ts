// "What it can become" on Cooking now: from two ticked ingredients on, up to five dishes with what
// of the pan each uses and what it lacks; one quiet line when none (the choice is ./can-become.ts,
// the rule src/dishes/pan-dishes.ts). A tap on a frame offered with another filling chooses that
// filling first, as the frame's page would (kept while the app is open, never stored). Asked again
// only when the pan changes: the search redraws the list under it on every key.
import type { PanDish } from '../../dishes/pan-dishes';
import { applyFillings } from '../../dishes/without-shopping';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { becomeNow } from './can-become';

/** The least ticked ingredients for the section (the issue's rule). */
export const BECOME_FROM = 2;
/** At most this many lacking lines are named; more say how many. */
const NAMED = 2;

const t = strings.cook;

/** True when the pan holds enough for the section. */
export const becomeShown = (pan: readonly string[]): boolean => pan.length >= BECOME_FROM;

/** "lacks: coconut milk", "lacks 3 more", or nothing when the dish lacks nothing. */
export const lacksLine = (dish: Pick<PanDish, 'lacking' | 'lacks'>): string | undefined =>
  dish.lacking === 0
    ? undefined
    : dish.lacking <= NAMED && dish.lacks.length === dish.lacking
      ? t.becomeLacks(dish.lacks.join(', '))
      : t.becomeLacksMore(dish.lacking);

const row = (dish: PanDish, nameOf: (id: string) => string): HTMLElement => {
  const item = el('li');
  const a = el('a', 'entry-row row-link become-row');
  a.href = dish.entry.href;
  a.append(
    el('span', 'entry-name', dish.entry.name),
    el('span', 'entry-meta', t.becomeUses(dish.uses.map(nameOf).join(', '))),
  );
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
  /** Asks again when the pan is not the one asked last. */
  refresh(pan: readonly string[]): void;
}

export const becomeSection = (nameOf: (id: string) => string): BecomeSection => {
  let asked: string | undefined;
  let shown: HTMLElement[] = [];
  return {
    nodes: () => shown,
    refresh(pan) {
      const key = pan.join('\u0000');
      if (key === asked) return;
      asked = key;
      if (!becomeShown(pan)) {
        shown = [];
        return;
      }
      const dishes = becomeNow(pan);
      if (dishes.length === 0) {
        shown = [el('p', 'muted cooking-become-none', t.becomeNone)];
        return;
      }
      const list = el('ul', 'rows cooking-become-list');
      list.setAttribute('aria-label', t.becomeHeading);
      list.append(...dishes.map((d) => row(d, nameOf)));
      shown = [el('h2', 'cooking-become-heading', t.becomeHeading), list];
    },
  };
};

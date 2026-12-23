// "Ideas for today" at the top of Today (docs/behaviour.md, Today's ideas): chips for what the cook
// feels like, one main idea as a large card, two smaller ideas below it and "Other ideas". All of
// them are one walk over every dish (src/dishes/walk.ts): "Something else" and "Other ideas" step
// along it, so an idea is not shown twice until every dish was. The place in the walk and the
// chips are kept until the page closes (nothing is stored); the one dish filter ("Without meat and
// fish") narrows it and is the one kept setting. The same day gives the same order.
import { currentDishFilter, DISH_FILTER_KEY } from '../../browse/filter';
import { activeChoices } from '../../browse/list-view';
import { catalogueEntries, loadNames } from '../../classics/names';
import { today } from '../../notebook';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { filterChoiceLabel } from '../dish-filter';
import { cravingChips } from './craving-chips';
import { cravingsHere, ideasNow } from './idea-data';
import { mainIdea, smallIdea } from './idea-card';
import { skillLine } from './skill-line';

const t = strings.cook;

/** The place in the walk, the chips and the day they belong to: until the page closes. */
const asked = { day: '', at: 0, cravings: new Set<string>() };

export interface IdeasSection {
  element: HTMLElement;
  /** Draws again, for a change of the dish filter. */
  redraw: () => void;
}

/**
 * The section; hidden while there is no dish at all.
 * @param after - Stands right under the main idea ("I have …"); alone while there is no idea.
 */
export const ideasSection = (after: HTMLElement): IdeasSection => {
  const element = el('div', 'cook-ideas-place');
  const section = el('section', 'cook-ideas');
  const heading = el('h2', 'cook-ideas-heading', t.ideasHeading);
  heading.id = 'cook-ideas-heading';
  section.setAttribute('aria-labelledby', heading.id);
  const filterLine = el('p', 'muted cook-ideas-filter');
  const nearest = el('p', 'note-quiet cook-ideas-nearest', t.cravingsNearest);
  const main = el('div', 'idea-main-slot');
  const list = el('ul', 'rows cook-ideas-list');
  list.setAttribute('aria-label', t.ideasListLabel);
  const skill = skillLine();
  const other = el('button', 'btn quiet cook-ideas-other', t.ideasOther);
  other.type = 'button';
  other.setAttribute('aria-label', t.ideasOtherLabel);

  // False until the catalogue is there (or could not be read): a change before then draws nothing,
  // the first draw follows.
  let ready = catalogueEntries().size > 0;
  const draw = (): void => {
    if (!ready) return;
    const day = today();
    if (asked.day !== day) {
      asked.day = day;
      asked.at = 0;
      asked.cravings = new Set();
    }
    const walked = ideasNow(asked.at, 3, [...asked.cravings]);
    section.hidden = walked.ideas.length === 0;
    if (section.hidden) element.append(after);
    else if (main.nextSibling !== after) main.after(after);
    section.dataset.drawn = 'true';
    chips.update(cravingsHere(), asked.cravings);
    nearest.hidden = !walked.nearest;
    const choices = activeChoices(currentDishFilter())
      .filter((c) => c.kind !== 'meatFree')
      .map(filterChoiceLabel);
    filterLine.hidden = choices.length === 0;
    filterLine.textContent = choices.length === 0 ? '' : t.ideasFilter(choices.join(' · '));
    const [first, ...rest] = walked.ideas;
    const more = walked.total > 1;
    main.replaceChildren(
      ...(first === undefined ? [] : [mainIdea(first, more ? step(1, true) : undefined)]),
    );
    list.replaceChildren(...rest.map(smallIdea));
    other.hidden = !more;
    skill.update();
  };
  /** A click handler moving along the walk by `n` places; `keep` puts the focus on the new card's button. */
  function step(n: number, keep = false): () => void {
    return () => {
      asked.at += n;
      draw();
      if (keep) main.querySelector<HTMLElement>('.idea-else')?.focus();
    };
  }
  const chips = cravingChips(
    (id) => {
      if (asked.cravings.has(id)) asked.cravings.delete(id);
      else asked.cravings.add(id);
      asked.at = 0;
      draw();
    },
    () => {
      asked.at = 0;
      draw();
    },
  );
  other.addEventListener('click', step(3));
  // The filter kept by another tab or another part of the page: the ideas follow without a reload.
  const onStorage = (e: StorageEvent): void => {
    if (!section.isConnected) return window.removeEventListener('storage', onStorage);
    if (e.key === null || e.key === DISH_FILTER_KEY) {
      asked.at = 0;
      draw();
    }
  };
  window.addEventListener('storage', onStorage);
  section.append(heading, chips.element, filterLine, nearest, main, list, other, skill.element);
  element.append(section);

  // The catalogue gives the characters of the shipped dishes and the parents the season table
  // reads: the ideas are drawn once it is there (or could not be read), so that they do not change
  // before the cook's eyes. Where it is there already (the way back from a dish) they are drawn
  // at once, so that the list below does not move after the place it was left at is restored.
  if (ready) draw();
  else {
    section.hidden = true;
    const first = (): void => {
      ready = true;
      draw();
    };
    void loadNames().then(first, first);
  }
  return { element, redraw: draw };
};

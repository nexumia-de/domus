// "Ideas for today" at the top of Cook (docs/behaviour.md, Today's ideas): up to three dishes with
// the reason each is offered, drawn by `todaysIdeas` (src/dishes/ideas.ts) from what the notebook
// knows: favourites, the days dishes were cooked, the verdicts, the season table. No input and no
// stock. The ideas are the same all day; "Other ideas" is the next round, kept until the page
// closes (nothing is stored). The one dish filter narrows them and a line says when it does.
import { dishEntries } from '../../browse/entries';
import type { DishEntry } from '../../browse/entry';
import { currentDishFilter } from '../../browse/filter';
import { activeChoices } from '../../browse/list-view';
import { characterLabel } from '../../characters/view';
import { currentLang } from '../../classics/lang';
import { catalogueEntries, ingredientLabel, loadNames } from '../../classics/names';
import { cookedDaysByKey } from '../../dishes/cooked-days';
import { todaysIdeas, type Idea } from '../../dishes/ideas';
import { withoutShoppingNow } from '../../dishes/without-shopping';
import {
  cookedByFamily,
  cookedDishes,
  getIngredient,
  listDishes,
  localToday,
  notebook,
  verdictOf,
} from '../../notebook';
import { monthOf, seasonNames } from '../../season/dish';
import { produceOfClassic, produceOfDish } from '../../season/produce';
import { SEASONS } from '../../season/table';
import { dishClassics } from '../../classics/content';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { filterChoiceLabel } from '../dish-filter';

const t = strings.cook;

/** The round of "Other ideas" and the day it belongs to: until the page closes, as the search is. */
const asked = { day: '', round: 0 };

const KIND_LABEL = { proven: t.ideaProven, close: t.ideaClose, season: t.ideaSeason } as const;

const reasonOf = (idea: Idea): string => {
  const lang = currentLang();
  if (idea.kind === 'proven') {
    const when = t.ago(idea.daysAgo);
    if (idea.why === 'favourite') return t.ideaProvenFavourite(when);
    return idea.why === 'good' ? t.ideaProvenGood(when) : t.ideaProvenOwn(when);
  }
  if (idea.kind === 'close') {
    const shared = idea.shared.map((id) => characterLabel(id, lang)).join(', ');
    return t.ideaCloseLike(idea.like.name, shared);
  }
  return t.ideaSeasonNames(idea.names.join(', '));
};

/** The names of the produce of an entry that is harvested in the month of `day`. */
const seasonOfEntry = (day: string): ((entry: DishEntry) => string[]) => {
  const lang = currentLang();
  const month = monthOf(day);
  const classics = new Map(dishClassics().map((c) => [c.id, c]));
  const dishes = new Map(listDishes().map((d) => [d.id, d]));
  const nb = notebook();
  const names = {
    parentOf: (id: string) => (getIngredient(id) ?? catalogueEntries().get(id))?.parentId,
    nameOf: (id: string) => ingredientLabel(id, lang),
  };
  // Each entry is asked once per draw, however many rounds the draw goes through.
  const known = new Map<string, string[]>();
  return (entry) => {
    const kept = known.get(entry.key);
    if (kept !== undefined) return kept;
    const classic = entry.origin === 'shipped' ? classics.get(entry.id) : undefined;
    const dish = entry.origin === 'own' ? dishes.get(entry.id) : undefined;
    const lines =
      classic !== undefined
        ? produceOfClassic(classic)
        : dish !== undefined
          ? produceOfDish(nb, dish)
          : [];
    const found = seasonNames(lines, month, SEASONS, names);
    known.set(entry.key, found);
    return found;
  };
};

/** The ideas for today as the notebook has them now. */
const ideasNow = (round: number): Idea[] => {
  const filter = currentDishFilter();
  const day = localToday();
  // "Without shopping" may give a frame another filling, so the entries are read after it, as the
  // list below does.
  const noShopping = filter.noShopping === true ? withoutShoppingNow() : undefined;
  const entries = dishEntries();
  const verdicts = new Map(
    entries.flatMap((e) => {
      const v = verdictOf(e.origin, e.id);
      return v === undefined ? [] : [[e.key, v.verdict] as const];
    }),
  );
  return todaysIdeas(
    {
      entries,
      filter,
      ...(noShopping === undefined ? {} : { noShopping }),
      today: day,
      cooked: cookedDaysByKey(listDishes(), cookedByFamily(), cookedDishes().shipped),
      verdicts,
      inSeason: seasonOfEntry(day),
    },
    round,
  );
};

export interface IdeasSection {
  element: HTMLElement;
  /** Draws again, for a change of the dish filter. */
  redraw: () => void;
}

/** The section; hidden while there is no idea. */
export const ideasSection = (): IdeasSection => {
  const section = el('section', 'cook-ideas');
  const heading = el('h2', 'cook-ideas-heading', t.ideasHeading);
  heading.id = 'cook-ideas-heading';
  section.setAttribute('aria-labelledby', heading.id);
  const filterLine = el('p', 'muted cook-ideas-filter');
  const list = el('ul', 'rows cook-ideas-list');
  list.setAttribute('aria-label', t.ideasListLabel);
  const other = el('button', 'btn quiet cook-ideas-other', t.ideasOther);
  other.type = 'button';
  other.setAttribute('aria-label', t.ideasOtherLabel);
  section.append(heading, filterLine, list, other);

  // False until the catalogue is there (or could not be read): a change of the filter before
  // then draws nothing, the first draw follows.
  let ready = catalogueEntries().size > 0;
  const draw = (): void => {
    if (!ready) return;
    const day = localToday();
    if (asked.day !== day) {
      asked.day = day;
      asked.round = 0;
    }
    const ideas = ideasNow(asked.round);
    section.hidden = ideas.length === 0;
    section.dataset.drawn = 'true';
    const choices = activeChoices(currentDishFilter()).map(filterChoiceLabel);
    filterLine.hidden = choices.length === 0;
    filterLine.textContent = choices.length === 0 ? '' : t.ideasFilter(choices.join(' · '));
    list.replaceChildren(
      ...ideas.map((idea) => {
        const item = el('li');
        item.dataset.idea = idea.kind;
        const a = el('a', 'entry-row row-link idea-row');
        a.href = idea.entry.href;
        const reason = el('span', 'entry-meta idea-reason', reasonOf(idea));
        a.append(
          el('span', 'idea-kind', KIND_LABEL[idea.kind]),
          el('span', 'entry-name', idea.entry.name),
          reason,
          // Whose judgement a season is, on its own line as on the dish page.
          ...(idea.kind === 'season'
            ? [el('span', 'entry-meta season-basis', strings.classics.seasonBasis)]
            : []),
        );
        item.append(a);
        return item;
      }),
    );
  };
  other.addEventListener('click', () => {
    asked.round += 1;
    draw();
  });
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
  return { element: section, redraw: draw };
};

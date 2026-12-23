// The list pane of My dishes, the part Mine opens: the favourites, own and shipped, then the
// user's own dishes, for editing and building on, under one search (notebook-list.ts). It is the
// screen's list, and stands beside a dish opened from it from 720 px, a shipped favourite too. The
// other shipped dishes are on Dishes and only there; "Keep in my notebook" on one brings it here
// (docs/decisions/sauces-are-parts.md).
import type { Origin } from '../browse/entry';
import { dishEntries } from '../browse/entries';
import { currentLang } from '../classics/lang';
import { cookedDaysByKey } from '../dishes/cooked-days';
import { dishRows, favouriteRows } from '../dishes/list';
import {
  cookedByFamily,
  cookedDishes,
  listDishes,
  markedDishes,
  onCookedChange,
  onFavouriteChange,
} from '../notebook';
import { hashFor } from '../router';
import { formatDate } from '../shared/locale';
import { el } from '../shell/el';
import { strings } from '../strings';
import { courseLabel, cuisineLabel } from './dish-filter';
import type { PaneOptions } from './entry-list';
import { noteOpenedFromList } from './list-return';
import { notebookExtras } from './notebook-extras';
import {
  notebookList,
  type NotebookListRows,
  type NotebookListState,
  type NotebookListText,
} from './notebook-list';
import { notebookTabs } from './notebook-tabs';

/** The search text and the origin choice survive navigation between the list and the details. */
const state: NotebookListState = { query: '' };

/** The list's actions: a new dish, and a dish put together by chance (not while the store is closed). */
export const dishesExtras = (): ReturnType<typeof notebookExtras> => {
  const base = notebookExtras('dishes');
  if (base.actions.length === 0) return base;
  const random = el('a', 'btn quiet random-link', strings.dishes.pickLink);
  random.href = hashFor('dishes', undefined, 'random');
  return { ...base, actions: [...base.actions, random] };
};

const LABELS = {
  course: courseLabel,
  cuisine: cuisineLabel,
  cooked: (date: string) => strings.cook.rowCooked(formatDate(date)),
  own: strings.browse.rowOrigin.own,
};

const text = (): NotebookListText => ({
  title: strings.screens.dishes.title,
  searchLabel: strings.notebook.searchLabel,
  listLabel: strings.dishes.listLabel,
  empty: strings.screens.dishes.empty,
  emptyNotebook: strings.empty.dishes,
  guidanceSummary: strings.screens.dishes.guidanceSummary,
  guidance: strings.screens.dishes.guidance,
  originAny: strings.browse.originAny,
});

const read = (): NotebookListRows => {
  const own = listDishes();
  const byFamily = cookedByFamily();
  const marked = markedDishes();
  // Without a mark the entries of the shipped dishes are not derived for nothing.
  const favourites =
    marked.own.size + marked.shipped.size === 0
      ? []
      : favouriteRows(
          dishEntries(),
          LABELS,
          currentLang(),
          cookedDaysByKey(own, byFamily, cookedDishes().shipped),
        );
  return { rows: dishRows(own, LABELS, byFamily), favourites };
};

export const dishesPane = (options: PaneOptions): HTMLElement => {
  const { pane, redraw } = notebookList(
    'dishes-pane',
    read,
    state,
    text(),
    options,
    // "Back to the list" on the dish then returns here, also from a shipped favourite.
    (row) => noteOpenedFromList('dishes', row.href),
  );
  // The star and the day a dish was cooked change on the dish page beside the list (from 720 px):
  // the rows follow at once; the search, the scroll and the focus on the dish page stay.
  const follow = (listen: (changed: () => void) => () => void): void => {
    const stop = listen(() => (pane.isConnected ? redraw() : stop()));
  };
  follow(onFavouriteChange);
  follow(onCookedChange);
  return pane;
};

/** The pane beside a dish that was opened from it. */
export const dishesPaneBeside = (current: string, currentOrigin: Origin): HTMLElement =>
  dishesPane({
    asHeading: false,
    tabs: notebookTabs('dishes'),
    current,
    currentOrigin,
    ...dishesExtras(),
  });

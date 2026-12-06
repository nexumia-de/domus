// Variety, #/variety, a part of the Notebook (docs/behaviour.md#variety): what the days kept per
// dish say about the cooking of the last twelve months by cuisine, frame and technique, and what was
// cooked before but not in the last three months, each a link to the dishes. Derived each time from
// the days, the steps and the one dish filter; nothing is stored, nothing is counted towards a goal.
import { daysBetween, pickText, varietyOf } from '@culina/engine';
import type { VarietyKind } from '@culina/engine';
import { dishEntries } from '../browse/entries';
import { currentDishFilter, isEmptyFilter, keepDishFilter } from '../browse/filter';
import { techniques } from '../classics/content';
import { currentLang } from '../classics/lang';
import { cookedDaysByKey } from '../dishes/cooked-days';
import { withoutShoppingNow } from '../dishes/without-shopping';
import { cookedByFamily, cookedDishes, listDishes, localToday } from '../notebook';
import { hashFor } from '../router';
import { el } from '../shell/el';
import { pageHead } from '../shell/page-head';
import { strings } from '../strings';
import { practisingDishes } from '../techniques/dishes';
import { varietyDishes } from '../variety/dishes';
import { cuisineLabel } from './dish-filter';
import { notebookTabs } from './notebook-tabs';
import { filterLine } from './technique-page';

const t = strings.variety;

/** One kind of value: its heading, how a value is named and where its dishes are. */
interface Kind {
  key: 'cuisines' | 'frames' | 'techniques';
  heading: string;
  nameOf: (id: string) => string | undefined;
  /** The address of its dishes; `onOpen` runs before the link is followed. */
  open: (id: string) => { href: string; onOpen?: () => void };
}

const kinds = (): Kind[] => {
  const lang = currentLang();
  const frames = new Map(
    dishEntries().flatMap((e) => (e.origin === 'shipped' && e.frame === true ? [[e.id, e]] : [])),
  );
  const named = new Map(techniques().map((x) => [x.id, pickText(x.name, lang)]));
  return [
    {
      key: 'cuisines',
      heading: t.cuisines,
      nameOf: cuisineLabel,
      // The dishes of a cuisine are the one list under that choice, the others kept.
      open: (id) => ({
        href: hashFor('cook'),
        onOpen: () => keepDishFilter({ ...currentDishFilter(), cuisine: id }),
      }),
    },
    {
      key: 'frames',
      heading: t.frames,
      nameOf: (id) => frames.get(id)?.name,
      open: (id) => ({ href: hashFor('classic', id) }),
    },
    {
      key: 'techniques',
      heading: t.techniques,
      nameOf: (id) => named.get(id),
      open: (id) => ({ href: hashFor('techniques', id) }),
    },
  ];
};

/** The values of a kind that have a name (content a newer pack lacks is left out), by name. */
const byName = <T extends { id: string }>(
  kind: Kind,
  values: readonly T[],
  lang: string,
): (T & { name: string })[] =>
  values
    .flatMap((v) => {
      const name = kind.nameOf(v.id);
      return name === undefined ? [] : [{ ...v, name }];
    })
    .sort((a, b) => a.name.localeCompare(b.name, lang));

/** The list of a kind for the last twelve months, or none when no value of it has a name. */
const yearList = (
  kind: Kind,
  found: VarietyKind['thisYear'],
  lang: string,
): HTMLElement | undefined => {
  // Most dishes first, equal counts by name.
  const rows = byName(kind, found, lang).sort((a, b) => b.count - a.count);
  if (rows.length === 0) return undefined;
  const list = el('ul', 'rows variety-list');
  list.setAttribute('aria-label', t.listLabel(kind.heading, t.yearHeading));
  for (const row of rows) {
    const line = el('div', 'row-link variety-row');
    line.append(
      el('span', 'variety-name', row.name),
      el('span', 'note-quiet', strings.classics.techniques.dishCount(row.count)),
    );
    const item = el('li');
    item.append(line);
    list.append(item);
  }
  return list;
};

/** The list of a kind for "Not for a long time", or none when no value of it has a name. */
const longList = (
  kind: Kind,
  found: VarietyKind['notForLong'],
  today: string,
  lang: string,
): HTMLElement | undefined => {
  // The longest ago first, as the engine gives them; the names stay with their values.
  const names = new Map(byName(kind, found, lang).map((v) => [v.id, v.name]));
  const rows = found.flatMap((row) => {
    const name = names.get(row.id);
    return name === undefined ? [] : [{ ...row, name }];
  });
  if (rows.length === 0) return undefined;
  const list = el('ul', 'rows variety-list');
  list.setAttribute('aria-label', t.listLabel(kind.heading, t.longHeading));
  for (const row of rows) {
    const ago = strings.cook.ago(daysBetween(row.last, today) ?? 0);
    const { href, onOpen } = kind.open(row.id);
    const link = el('a', 'row-link variety-row');
    link.href = href;
    link.dataset.kind = kind.key;
    link.dataset.id = row.id;
    link.setAttribute('aria-label', t.openLabel(row.name, ago));
    link.append(el('span', 'variety-name', row.name), el('span', 'note-quiet', t.lastCooked(ago)));
    if (onOpen !== undefined) link.addEventListener('click', onOpen);
    const item = el('li');
    item.append(link);
    list.append(item);
  }
  return list;
};

/** A heading and the lists of the kinds that have rows, or the sentence that none has. */
const section = (
  heading: string,
  intro: string | undefined,
  lists: { kind: Kind; list: HTMLElement | undefined }[],
  none: string,
): HTMLElement => {
  const block = el('section', 'variety-section');
  block.append(el('h2', undefined, heading));
  if (intro !== undefined) block.append(el('p', 'note-quiet', intro));
  const shown = lists.flatMap(({ kind, list }) => (list === undefined ? [] : [{ kind, list }]));
  if (shown.length === 0) block.append(el('p', 'note-quiet variety-none', none));
  for (const { kind, list } of shown) block.append(el('h3', 'variety-kind', kind.heading), list);
  return block;
};

export const varietyScreen = (): HTMLElement => {
  const lang = currentLang();
  pageHead({ title: t.title });
  const screen = el('section', 'screen variety-screen');
  screen.append(notebookTabs('variety'));
  const filter = currentDishFilter();
  const staples = filter.noShopping === true ? withoutShoppingNow() : undefined;
  const today = localToday();
  const days = cookedDaysByKey(listDishes(), cookedByFamily(), cookedDishes().shipped);
  const variety = varietyOf(varietyDishes(practisingDishes(), days, filter, staples), today);
  screen.append(el('p', 'note-quiet', t.intro), ...filterLine(filter));
  if (!variety.cooked) {
    const none = isEmptyFilter(filter) ? t.emptyNone : t.emptyFiltered;
    screen.append(el('p', 'note-quiet variety-empty', none));
    return screen;
  }
  const all = kinds();
  screen.append(
    section(
      t.yearHeading,
      undefined,
      all.map((kind) => ({ kind, list: yearList(kind, variety[kind.key].thisYear, lang) })),
      t.yearNone,
    ),
    section(
      t.longHeading,
      t.longIntro,
      all.map((kind) => ({
        kind,
        list: longList(kind, variety[kind.key].notForLong, today, lang),
      })),
      t.longNone,
    ),
  );
  return screen;
};

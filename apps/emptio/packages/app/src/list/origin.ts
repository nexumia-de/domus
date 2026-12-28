// Why an entry is on the list, in words: typed on a day (list/day.ts), from a recipe of another app (by that
// app's visible name, not its id), or a staple. The web entry screen and the native entry page say
// it the same way.
import type { Entry, Origin } from '@nexumia-de/list';
import type { Strings } from '../strings';

/** The visible names of the apps that put recipes on the list; an unknown id is shown as it is. */
const APPS: Readonly<Record<string, string>> = {
  culina: "Cook's Workbench",
  mixtura: 'Drink Builder',
};

/** The visible name of the app an origin names. */
export const appName = (id: string): string => APPS[id] ?? id;

/**
 * One origin of an entry as the entry screen says it; `addedAt` is the entry's, `when` says a day
 * (`dayText`: undefined for today).
 */
export const originText = (
  origin: Origin,
  addedAt: string,
  t: Pick<Strings, 'entry'>,
  when: (at: string) => string | undefined,
): string =>
  origin.kind === 'typed'
    ? t.entry.typed(when(addedAt))
    : origin.kind === 'recipe'
      ? t.entry.recipe(appName(origin.app), origin.title)
      : t.entry.staple;

/** Why an entry is on the list and when it was bought, as one line. */
export const whyText = (
  entry: Pick<Entry, 'origins' | 'addedAt' | 'bought'>,
  t: Pick<Strings, 'entry'>,
  when: (at: string) => string | undefined,
): string =>
  [
    ...entry.origins.map((origin) => originText(origin, entry.addedAt, t, when)),
    ...(entry.bought === undefined ? [] : [t.entry.boughtOn(when(entry.bought.at))]),
  ].join(' · ');

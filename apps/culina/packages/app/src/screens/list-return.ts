// The way back from a dish to the list it was opened from (the one list of Dishes or My
// dishes under Mine), with the filter as
// the user left it: a link inside the app never changes the filter. A row of the list notes where
// it was tapped; the dish screen then marks its history entry with that list, so that "Back to
// the list" is the browser's back while the entry before it is that list (also after a reload or
// a trip to the cook screen and back). A dish opened any other way (a bookmark, a link from
// elsewhere) leads to the list the dish belongs to: an own dish to My dishes, a shipped
// one to Dishes. A history entry marked by an older version with the start screen (#/start, gone
// since docs/decisions/cook-screen.md) counts as Dishes. The mark of the one list is `cook`, the
// name it had, so that the entries of older versions keep working.
import { hashFor, type Route } from '../router';
import type { PageBack } from '../shell/page-head';
import { strings } from '../strings';

/** The one list of Dishes (`cook`), or My dishes under Mine (the own ones and the favourites). */
export type ListScreen = 'cook' | 'dishes';

interface FromList {
  fromList: ListScreen;
}

/** The row tapped last: its list and the dish's hash, until the dish screen claims it. */
let tapped: { list: ListScreen; hash: string } | undefined;

/** Called by a row of the list when it is tapped. */
export const noteOpenedFromList = (list: ListScreen, hash: string): void => {
  tapped = { list, hash };
};

/** The list a history entry is marked with; `start` was the list of an older version. */
const listOf = (state: unknown): ListScreen | undefined => {
  const list: unknown = (state as { fromList?: unknown } | null)?.fromList;
  if (list === 'cook' || list === 'start') return 'cook';
  return list === 'dishes' ? 'dishes' : undefined;
};

/** The list this dish screen's history entry was opened from, if any. */
export const openedFrom = (): ListScreen | undefined => {
  try {
    if (tapped !== undefined && window.location.hash === tapped.hash) {
      // Kept beside what the entry holds already (the shell's id for the place: shell/place.ts).
      const state: unknown = window.history.state;
      const kept = state !== null && typeof state === 'object' ? state : {};
      window.history.replaceState({ ...kept, fromList: tapped.list } satisfies FromList, '');
      tapped = undefined;
    }
    return listOf(window.history.state);
  } catch {
    return undefined;
  }
};

/**
 * "Back to the list" in the header: back in the history to the list it came from, else `fallback`
 * (the list the dish belongs to). `listBeside`: the list stands beside the page from 720 px.
 */
export const backToList = (fallback: Route, listBeside: boolean): PageBack => {
  const from = openedFrom();
  return {
    label: strings.browse.backToList,
    href: hashFor(from === 'cook' ? 'browse' : (from ?? fallback)),
    ...(from === undefined ? {} : { history: true as const }),
    ...(listBeside ? { listBeside: true as const } : {}),
  };
};

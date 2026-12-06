// Culina's wiring of the shared frame (`@nexumia-de/hospes/frame`): the one header with the title,
// the way back and the actions, the sync icon with its banner, the toast. The pieces are made once
// and every screen is shown through them; the app brings the titles, the words and Settings.
import {
  createHeader,
  createSyncIndicator,
  createToaster,
  headerLink,
} from '@nexumia-de/hospes/frame';
import { type StatusWords } from '@nexumia-de/hospes';
import { icon } from '../icons/icons';
import { stockOnline, stockStatus, stockSpaces } from '../notebook';
import { type Route } from '../router';
import { strings } from '../strings';
import { type PageHead } from './page-head';

const { notInStep, notInStepShort, reasons, ...status } = strings.stock.status;
/** The words of the sync icon: the stock's own, under the names and failure codes of hospes. */
const words: StatusWords = {
  ...status,
  failed: notInStep,
  failures: {
    unauthorised: reasons.access,
    'not-found': reasons.notFound,
    unreachable: reasons.unreachable,
    blocked: reasons.wait,
    server: reasons.server,
    conflict: reasons.conflict,
    storage: reasons.storage,
    'wrong-key': reasons.otherSpace,
    'newer-version': reasons.newer,
    other: reasons.unreadable,
  },
};

/** The screens that read or set the stock say its sync state in the header. */
const SHOWS_SYNC: readonly Route[] = ['cook', 'stock', 'classic'];

const online = (): boolean => globalThis.navigator?.onLine !== false;

export interface Frame {
  /** The header and the sync banner, to put above the page. */
  top: HTMLElement[];
  /** The live region of the toast; goes into a positioned container above the page's lower edge. */
  toast: HTMLElement;
  /** The page's one `h1`, which takes the focus after a change of screen. */
  heading: HTMLElement;
  /** Fills the header for the page shown. */
  show(head: PageHead, route: Route): void;
  /** The sync state of the stock changed (or the connection). */
  updateSync(): void;
  /** Says something from any screen: a toast with an optional Undo. */
  say(text: string, undo?: { label: string; run: () => void }): void;
  /** Takes the toast away. */
  clearToast(): void;
}

export const createFrame = (): Frame => {
  const toaster = createToaster();
  toaster.node.dataset['testid'] = 'toast';
  const header = createHeader();
  const sync = createSyncIndicator({
    words,
    now: () => new Date().toISOString(),
    bannerText: notInStepShort,
    retryLabel: status.retry,
    say: (text) => toaster.say(text),
    retry: stockOnline,
  });
  // On a phone Settings is the gear in the header; from 720 px it is the last entry of the rail.
  const gear = headerLink(strings.nav.settings, icon('settings'), '#/settings');
  gear.classList.add('settings-link');
  // "Back to the list" goes back in the history when the page was opened from the list.
  header.node.addEventListener('click', (event) => {
    const target =
      event.target instanceof Element ? event.target.closest('[data-history-back]') : null;
    if (target === null || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    event.preventDefault();
    window.history.back();
  });
  let route: Route | undefined;

  const updateSync = (): void => {
    const shown =
      route !== undefined && SHOWS_SYNC.includes(route) && stockSpaces().used !== undefined;
    sync.update(shown ? stockStatus() : undefined, online());
  };

  return {
    top: [header.node, sync.banner],
    toast: toaster.node,
    heading: header.heading,
    say: (text, undo) => toaster.say(text, undo),
    clearToast: () => toaster.clear(),
    updateSync,
    show(head, current) {
      route = current;
      updateSync();
      if (current === 'settings') gear.setAttribute('aria-current', 'page');
      else gear.removeAttribute('aria-current');
      // The header is drawn again with every change of the head (a dish's name once the catalogue
      // is read): the title keeps the focus it was given after the change of screen.
      const titleFocused = document.activeElement === header.heading;
      const { back } = head;
      const subtitle =
        head.subtitle === undefined ? undefined : document.createTextNode(head.subtitle);
      header.show({
        title: head.title,
        ...(back && {
          back: {
            label: back.label,
            href: back.href,
            attrs: {
              ...(back.history && { 'data-history-back': '' }),
              ...(back.listBeside && { 'data-list-beside': '' }),
            },
          },
        }),
        ...(subtitle && { subtitle }),
        actions: [...(head.actions ?? []), sync.button, gear],
      });
      if (titleFocused) header.heading.focus({ preventScroll: true });
    },
  };
};

// Culina's wiring of the shared frame (`@nexumia-de/hospes/frame`): the one header with the title,
// the way back and the actions, the sync icon with its banner, the toast. The pieces are made once
// and every screen is shown through them; the app brings the titles, the words and Settings.
import {
  createHeader,
  createSyncIndicator,
  createToaster,
  headerLink,
  syncDe,
  syncEn,
} from '@nexumia-de/hospes/frame';
import { householdHref, type StatusWords } from '@nexumia-de/hospes';
import { currentLang } from '../classics/lang';
import { icon } from '../icons/icons';
import { stockOnline, stockStatus, stockSpaces } from '../notebook';
import { isDishScreen, type Action, type Route } from '../router';
import { e2eNow } from '../store/e2e-clock';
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

/** The screen shown: its route, the id in the address and the action. */
export interface Shown {
  route: Route;
  param: string | undefined;
  action: Action | undefined;
}

/**
 * The screens that read or set the stock say its sync state in the header: Today, the stock screens,
 * the page of a dish (shipped or own: what is ready in stock is not cooked again), cooking it and the
 * dish by chance.
 */
const showsSync = ({ route, param, action }: Shown): boolean =>
  route === 'cook' ||
  route === 'stock' ||
  action === 'cook' ||
  action === 'random' ||
  (isDishScreen(route, param) && action === undefined);

/** The clock of the stock's sync (the browser check's, `?e2e-now=`), so that "ago" is said by one clock. */
const now = e2eNow(globalThis.location.search) ?? ((): string => new Date().toISOString());

const online = (): boolean => globalThis.navigator?.onLine !== false;

export interface Frame {
  /** The header and the sync banner, to put above the page. */
  top: HTMLElement[];
  /** The live region of the toast; goes into a positioned container above the page's lower edge. */
  toast: HTMLElement;
  /** The page's one `h1`, which takes the focus after a change of screen. */
  heading: HTMLElement;
  /** Fills the header for the page shown. */
  show(head: PageHead, shown: Shown): void;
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
    now,
    bannerText: notInStepShort,
    retryLabel: status.retry,
    say: (text, action) => toaster.say(text, action),
    retry: stockOnline,
    // On this device only the details offer Set up sync, which opens Household (issue 97).
    setUp: {
      label: (currentLang() === 'de' ? syncDe : syncEn).setUp,
      href: () => {
        const { used } = stockSpaces();
        return used === undefined ? undefined : householdHref(used.id, 'connect');
      },
    },
  });
  // Settings is the gear in the header, at every width.
  const gear = headerLink(strings.nav.settings, icon('settings'), '#/settings');
  gear.classList.add('settings-link');
  // "Back to the list" goes back in the history when the page was opened from the list.
  header.node.addEventListener('click', (event) => {
    const target =
      event.target instanceof Element ? event.target.closest('[data-history-back]') : null;
    if (
      target === null ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    window.history.back();
  });
  let shown: Shown | undefined;
  const controls = (): HTMLElement[] => [
    ...header.node.querySelectorAll<HTMLElement>('h1, a[href], button'),
  ];

  const updateSync = (): void => {
    const says = shown !== undefined && showsSync(shown) && stockSpaces().used !== undefined;
    sync.update(says ? stockStatus() : undefined, online());
  };

  return {
    top: [header.node, sync.banner],
    toast: toaster.node,
    heading: header.heading,
    say: (text, undo) => toaster.say(text, undo),
    clearToast: () => toaster.clear(),
    updateSync,
    show(head, current) {
      shown = current;
      updateSync();
      if (current.route === 'settings') gear.setAttribute('aria-current', 'page');
      else gear.removeAttribute('aria-current');
      // The header is drawn again with every change of the head (a dish's name once the catalogue
      // is read) and every redraw of the screen (the notebook changed): the title, the arrow back or
      // the action that has the focus keeps it, by its place in the header.
      const focusAt = controls().indexOf(document.activeElement as HTMLElement);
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
      if (focusAt >= 0) controls()[focusAt]?.focus({ preventScroll: true });
    },
  };
};

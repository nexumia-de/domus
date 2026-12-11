// The sync status in the header: a small icon button (state as icon, accessible name and
// tooltip) whose tap says the details, and a slim banner with Retry that exists only on an
// error. Replaces the status line under the title.
import type { SyncStatus } from '../collection-sync';
import { statusText, type StatusWords } from '../status-text';
import { drawIcon, el } from './dom';
import { FRAME_ICONS } from './icons';
import { detailsAction, syncDisplay, type SyncDisplay } from './sync-display';
import type { ToastAction } from './toaster';

export interface SyncIndicatorOptions {
  words: StatusWords;
  /** The current time, read when the details are asked for, so that "2 min ago" is right. */
  now: () => string;
  /** The banner's one short line ("Sync failed"); the reason is in the details of the icon. */
  bannerText: string;
  retryLabel: string;
  /** Shows the details ("Synced 2 min ago") as a toast, with the action it offers. */
  say: (text: string, action?: ToastAction) => void;
  /** The banner's Retry. */
  retry: () => void;
  /**
   * What the details of a space on this device only offer instead of Sync now: `label`
   * (`syncEn.setUp`) opens `href()`, the address of Connect a storage for the shown space
   * (`householdHref(id, 'connect')`); undefined when the app cannot name one.
   */
  setUp?: { label: string; href: () => string | undefined };
  /** What the details of a space with a storage offer, if anything (Emptio: Sync now). */
  syncNow?: ToastAction;
  /** Opens an address; the browser's `location.assign` unless a test passes one. */
  go?: (href: string) => void;
}

export interface SyncIndicator {
  button: HTMLButtonElement;
  banner: HTMLElement;
  /** `status` undefined: no space is shown; the button is hidden. */
  update(status: SyncStatus | undefined, online: boolean): void;
}

export function createSyncIndicator(options: SyncIndicatorOptions): SyncIndicator {
  const { words } = options;
  const button = el('button', { class: 'fr-icon-btn fr-sync', type: 'button' });
  // Shown beside the icon from the breakpoint on, for the state that has no shared meaning yet.
  const word = el('span', { class: 'fr-sync-word', 'aria-hidden': 'true' });
  const bannerText = el('span', { class: 'fr-banner-text' }, options.bannerText);
  const retry = el('button', { class: 'fr-banner-action', type: 'button' }, options.retryLabel);
  retry.addEventListener('click', options.retry);
  const banner = el('div', { class: 'fr-banner', role: 'alert', hidden: true }, bannerText, retry);
  let shown: { status: SyncStatus | undefined; online: boolean } = {
    status: undefined,
    online: true,
  };
  let current: SyncDisplay | undefined;

  const text = (): string => statusText(words, shown.status, options.now(), shown.online);
  const go = options.go ?? ((href: string) => window.location.assign(href));
  /** Set up sync for a space on this device only, the app's Sync now for one with a storage. */
  const action = (): ToastAction | undefined => {
    const { setUp, syncNow } = options;
    const href = setUp?.href();
    const state = syncDisplay(shown.status, shown.online);
    const kind = detailsAction(state, { setUp: href !== undefined, syncNow: !!syncNow });
    if (kind === 'set-up' && setUp && href !== undefined)
      return { label: setUp.label, run: () => go(href) };
    return kind === 'sync-now' ? syncNow : undefined;
  };
  button.addEventListener('click', () => {
    const details = text();
    button.setAttribute('aria-label', details);
    button.title = details;
    options.say(details, action());
  });

  return {
    button,
    banner,
    update(status, online) {
      shown = { status, online };
      button.hidden = status === undefined;
      const state = syncDisplay(status, online);
      const label = text();
      button.setAttribute('aria-label', label);
      button.title = label;
      button.dataset.sync = state;
      if (state !== current) {
        current = state;
        button.replaceChildren(drawIcon(FRAME_ICONS[state]), word);
      }
      word.textContent = state === 'local' ? label : '';
      banner.hidden = state !== 'failed';
    },
  };
}

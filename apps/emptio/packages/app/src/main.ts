import { adapterFor, createIdbStore, householdHref } from '@nexumia-de/hospes';
import {
  createHeader,
  createSyncIndicator,
  createToaster,
  headerLink,
  syncDe,
  syncEn,
} from '@nexumia-de/hospes/frame';
import { createApp } from './app';
import { h } from './dom';
import { GITHUB_API } from './env';
import { KEYS, browserPrefs, langChoiceOf, langFor } from './prefs';
import { pullToSync } from './pull';
import { hashFor, parseHash, type Route } from './router';
import { categoriesScreen } from './screens/categories';
import type { Ctx, Screen } from './screens/context';
import { entryScreen } from './screens/entry';
import { listScreen } from './screens/list';
import { settingsScreen } from './screens/settings';
import { wordsScreen } from './screens/words';
import { stringsEn } from './strings';
import { stringsDe } from './strings-de';
import { registerServiceWorker } from './sw-register';

const prefs = browserPrefs();
const lang = langFor(langChoiceOf(prefs.get(KEYS.lang)), globalThis.navigator?.languages ?? []);
const t = lang === 'de' ? stringsDe : stringsEn;
document.documentElement.lang = lang;
document.title = t.appName;

const root = document.getElementById('app');
if (root) {
  const now = (): string => new Date().toISOString();
  const isOnline = (): boolean => navigator.onLine !== false;
  // What was said last: a short toast over the lower edge of the content, with Undo where there
  // is one; for screen readers it is a live region. An action takes the one before away.
  const toaster = createToaster();
  const app = createApp({
    store: createIdbStore(),
    now,
    newId: () => `e-${crypto.randomUUID()}`,
    prefs,
    names: { home: t.space.home, unnamed: t.space.unnamed },
    adapter: (storage) => adapterFor(storage, { apiBase: GITHUB_API }),
    isOnline,
    // Only to the KitchenOwl server a space was connected to (docs/kitchenowl.md).
    fetch: (url, init) => globalThis.fetch(url, init),
    onAct: () => toaster.clear(),
  });

  const ctx: Ctx = {
    app,
    t,
    lang,
    prefs,
    now,
    isOnline,
    say: (text, undo) => toaster.say(text, undo),
    go(hash) {
      window.location.hash = hash;
    },
  };

  const main = h('main', { id: 'main', class: 'app-main', tabindex: '-1' });
  const skip = h('a', { class: 'skip-link', href: '#main' }, t.skip);
  skip.addEventListener('click', (event) => {
    // The hash is the route, so move the focus instead of navigating.
    event.preventDefault();
    main.focus();
  });
  const header = createHeader();
  const sync = createSyncIndicator({
    words: t.status,
    now,
    bannerText: t.status.failedShort,
    retryLabel: t.status.retry,
    say: (text, action) => ctx.say(text, action),
    // A space with a storage: the details offer a sync now, also when the app does not sync by
    // itself. One on this device only has nothing to sync with: Set up sync opens Household.
    syncNow: { label: t.settings.syncNow, run: () => void app.syncNow() },
    setUp: {
      label: (lang === 'de' ? syncDe : syncEn).setUp,
      href: () => {
        const space = app.state().space;
        return space ? householdHref(space.id, 'connect') : undefined;
      },
    },
    retry: () => void app.syncNow(),
  });
  const settingsLink = headerLink(t.nav.settings, 'settings', hashFor.settings);
  // Pulling the list down from its top syncs, whether the app syncs by itself or not.
  const pull = pullToSync(main, {
    enabled: () => route.name === 'list',
    words: { pull: t.list.pull, release: t.list.release, syncing: t.status.syncing },
    run: () => app.syncNow(),
  });
  // What a screen keeps in reach of the thumb: the add field. The only permanent thing below.
  const dock = h('div', { class: 'app-dock' });
  // The frame fills the window; only `main` scrolls, so header and dock stay.
  root.classList.add('app-frame');
  root.append(
    skip,
    h('div', { class: 'app-top' }, header.node, sync.banner),
    h('div', { class: 'app-body' }, pull, main, toaster.node),
    dock,
  );

  const screenFor = (route: Route): Screen => {
    switch (route.name) {
      case 'list':
        return listScreen(ctx);
      case 'entry':
        return entryScreen(ctx, route.id);
      case 'categories':
        return categoriesScreen(ctx);
      case 'words':
        return wordsScreen(ctx);
      case 'settings':
        return settingsScreen(ctx);
    }
  };

  let screen: Screen | undefined;
  let route: Route = parseHash(window.location.hash);

  /** Where the back arrow leads: the page a screen is reached from. */
  function backOf(route: Route): string {
    if (route.name === 'words') return hashFor.categories;
    return route.name === 'categories' ? hashFor.settings : hashFor.list;
  }

  /** With more than one space the list says which one it shows, and switches. */
  function spaceSwitch(): HTMLElement | undefined {
    const { space, spaces } = app.state();
    if (route.name !== 'list' || space === undefined) return undefined;
    // One space on this device alone needs no name; a shared one says whose list it is.
    if (spaces.length < 2) {
      return app.status(space.id)?.kind === 'device-only'
        ? undefined
        : h('span', { class: 'space-name' }, space.name);
    }
    const select = h(
      'select',
      { class: 'space-select', 'aria-label': t.list.listOf },
      ...spaces.map((s) => h('option', { value: s.id, selected: s.id === space.id }, s.name)),
    );
    select.addEventListener('change', () => {
      // An Undo works on the space shown, so the one of the other space's list goes.
      toaster.clear();
      void app.choose(select.value);
    });
    return select;
  }

  /** The header says where we are and what can be done here; the sync icon follows the state. */
  function drawHeader(): void {
    const focused = document.activeElement?.classList.contains('space-select') === true;
    const state = app.state();
    sync.update(state.space ? app.status(state.space.id) : undefined, isOnline());
    if (focused) return;
    const subtitle = spaceSwitch();
    header.show({
      title: screen?.title() ?? t.appName,
      ...(route.name === 'list'
        ? {}
        : {
            back: {
              href: backOf(route),
              label: t.nav.back,
            },
          }),
      ...(subtitle ? { subtitle } : {}),
      actions: [sync.button, settingsLink],
    });
    // Categories is reached from Settings, and the words from Categories, so Settings stays the
    // current destination there.
    if (route.name === 'settings' || route.name === 'categories' || route.name === 'words') {
      settingsLink.setAttribute('aria-current', 'page');
    } else {
      settingsLink.removeAttribute('aria-current');
    }
  }

  function show(focusHeading: boolean): void {
    route = parseHash(window.location.hash);
    screen = screenFor(route);
    main.replaceChildren(screen.node);
    dock.replaceChildren(...(screen.dock ? [screen.dock] : []));
    drawHeader();
    const name = screen.title();
    document.title = route.name === 'list' ? t.appName : `${name} - ${t.appName}`;
    if (focusHeading) {
      header.heading.tabIndex = -1;
      header.heading.focus();
    }
    main.scrollTop = 0;
  }

  window.addEventListener('hashchange', () => show(true));
  app.subscribe(() => {
    screen?.update();
    drawHeader();
  });
  window.addEventListener('online', () => app.wake());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') app.wake();
  });
  show(false);
  void app.load();
  registerServiceWorker();
}

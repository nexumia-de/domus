// The native app: GTK 4 and libadwaita on GJS, the same list, actions, texts
// and sync as the web app (docs/native-linux.md).
import Adw from 'gi://Adw?version=1';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import { exit, programArgs } from 'system';
import {
  adapterFor,
  createFileStore,
  feedbackDe,
  feedbackEn,
  testGithub,
} from '@nexumia-de/hospes';
import {
  STYLES,
  accentCss,
  addStyle,
  applyStyle,
  choiceOf,
  createToasts,
  filePrefs,
  gioFiles,
  type CreateDeps,
  installAppMenu,
  installWebPlatform,
  keepFocusOff,
  randomBytes,
  soupFetch,
} from '@nexumia-de/gjs';
import { KEYS, createApp, stringsDe, stringsEn, type Lang } from '@emptio/app/core';
import { nativeDe, nativeEn } from './strings';
import { categoriesPage } from './ui/categories-page';
import type { Page, Ui } from './ui/context';
import { listPage } from './ui/list-page';
import { showPreferences } from './ui/preferences';

declare const __APP_ID__: string;
declare const __VERSION__: string;
declare const __GITHUB_API__: string;

installWebPlatform(randomBytes);

const lang: Lang = /^de([_.@-]|$)/.test(GLib.get_language_names()[0] ?? '') ? 'de' : 'en';
const t = lang === 'de' ? stringsDe : stringsEn;
const feedback = lang === 'de' ? feedbackDe : feedbackEn;
const n = lang === 'de' ? nativeDe : nativeEn;

// EMPTIO_DATA_DIR is for checks and screenshots: a folder of recorded data, never the person's.
const folder =
  GLib.getenv('EMPTIO_DATA_DIR') ?? GLib.build_filenamev([GLib.get_user_data_dir(), 'emptio']);
const files = gioFiles(folder);
const store = createFileStore(files);

/** This app in the issue forms' `app` field (docs/feedback.md). */
const REPORT_APP = 'Shopping List';

const application = new Adw.Application({
  application_id: __APP_ID__,
  flags: Gio.ApplicationFlags.DEFAULT_FLAGS,
});

// The app's whole stylesheet: its own accent colour (Green, the same as the web app's, white on
// it) and controls a finger taps at least 44 px (the toolkit's rules); libadwaita draws
// buttons and fields lower than that. The toast stands above the bottom bar as on the web: there
// is one after every tick now, and over the bar it would keep the add field from being tapped for
// 8 s (issue 227). The bar is 66 px high, the toast 46 px. What scrolls has room under its last
// row while a toast shows (root docs/design.md, "A toast leaves room"), more on a page without a bar.
const STYLE = `${accentCss('#1f6b4a')}
.emptio-target { min-height: 44px; min-width: 44px; }
.emptio-toasts > toast { margin-bottom: 78px; }
.has-toast .emptio-scrolls { padding-bottom: 46px; }
.has-toast .emptio-scrolls.emptio-no-bar { padding-bottom: 112px; }
`;

application.connect('activate', () => {
  const open = application.get_active_window();
  if (open) return open.present();
  addStyle(STYLE);

  const prefs = filePrefs(files);
  applyStyle(choiceOf(STYLES, prefs.get(KEYS.theme)));
  const now = (): string => new Date().toISOString();
  const fetch = soupFetch(`Emptio/${__VERSION__}`);
  const monitor = Gio.NetworkMonitor.get_default();
  const isOnline = (): boolean => monitor.get_network_available();
  const adapter: CreateDeps['adapter'] = (storage) =>
    adapterFor(storage, { apiBase: __GITHUB_API__, fetch, online: isOnline });
  // What creating a space needs; the token goes to the compiled-in GitHub address only.
  const setup: CreateDeps = {
    store,
    now,
    adapter,
    testGithub: (repository, token) =>
      testGithub({ repository, token, apiBase: __GITHUB_API__, fetch, online: isOnline }),
  };
  const app = createApp({
    store,
    now,
    newId: () => `e-${crypto.randomUUID()}`,
    prefs,
    names: { home: n.preferences.homeSpace, unnamed: n.preferences.unnamedSpace },
    adapter,
    isOnline,
    // Only to the KitchenOwl server a space was connected to (docs/kitchenowl.md).
    fetch: (url, init) => fetch(url, init),
    // The toast of the action before goes, so an Undo always belongs to the last one.
    onAct: () => toasts.clear(),
  });

  const nav = new Adw.NavigationView();
  const toasts = createToasts(nav);
  toasts.overlay.add_css_class('emptio-toasts');
  const window = new Adw.ApplicationWindow({
    application,
    title: t.appName,
    default_width: 420,
    default_height: 720,
    width_request: 360,
    height_request: 294,
    content: toasts.overlay,
  });
  /** The pages that are shown or under the shown one; each redraws on a change. */
  const pages = new Set<Page>();
  const push = (made: Page): void => {
    pages.add(made);
    nav.push(made.page);
  };
  const ui: Ui = {
    app,
    t,
    n,
    lang,
    prefs,
    now,
    nav,
    push,
    window,
    toast: toasts.toast,
    clearToast: toasts.clear,
    notice: toasts.notice,
  };

  const menu = installAppMenu(application, {
    window,
    labels: n.menu,
    entries: [
      {
        label: t.settings.syncNow,
        action: 'sync',
        run: () => void app.syncNow(),
        accels: ['<Control>r'],
      },
      { label: n.menu.categories, action: 'categories', run: () => push(categoriesPage(ui)) },
    ],
    showPreferences: () => showPreferences(ui, store, setup),
    report: { texts: feedback, appName: t.appName, app: REPORT_APP, version: __VERSION__, fetch },
    about: {
      comments: n.comments,
      support: n.support,
    },
  });
  nav.connect('popped', (_view: unknown, gone: unknown) => {
    for (const made of pages) if (made.page === gone) pages.delete(made);
  });

  const list = listPage(ui, menu);
  pages.add(list);
  nav.add(list.page);
  app.subscribe(() => {
    for (const made of pages) made.update();
  });
  // The window came to the front or the network is back: read again and sync.
  window.connect('notify::is-active', () => {
    if (window.is_active) app.wake();
  });
  monitor.connect('network-changed', () => {
    if (isOnline()) app.wake();
  });
  window.connect('close-request', () => {
    app.stop();
    return false;
  });
  window.present();
  // No text field has the focus when the window opens or a page is pushed, so no keyboard
  // covers the page.
  keepFocusOff(window, nav);
  void app.load();
});

exit(application.run([programArgs[0] ?? 'emptio', ...programArgs.slice(1)]));

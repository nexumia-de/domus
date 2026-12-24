// The native app: GTK 4 and libadwaita on GJS, the same drinks, stock and balance as the
// web app, from the same engine, built-in data and sync (docs/native-linux.md).
// The language module comes first: the web app's code (amounts) reads the device's language when
// it loads.
import { deviceLang } from '@nexumia-de/gjs/language';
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
import { newUserId } from '@mixtura/app/core';
import type { DisplaySystem } from '@mixtura/engine';
import { PREFS, createSession } from './session';
import { textsDe, textsEn } from './strings';
import type { Page, Ui } from './ui/context';
import { drinksPage } from './ui/drinks-page';
import { UNIT_SYSTEMS, showPreferences } from './ui/preferences';

declare const __APP_ID__: string;
declare const __VERSION__: string;
declare const __GITHUB_API__: string;
declare const __SEED__: unknown;

installWebPlatform(randomBytes);

const lang = deviceLang();
const t = lang === 'de' ? textsDe : textsEn;
const feedback = lang === 'de' ? feedbackDe : feedbackEn;

// MIXTURA_DATA_DIR is for checks and screenshots: a folder of recorded data, never the person's.
const folder =
  GLib.getenv('MIXTURA_DATA_DIR') ?? GLib.build_filenamev([GLib.get_user_data_dir(), 'mixtura']);
const files = gioFiles(folder);
const store = createFileStore(files);

/** This app in the issue forms' `app` field (docs/feedback.md). */
const REPORT_APP = 'Drink Builder';

const application = new Adw.Application({
  application_id: __APP_ID__,
  flags: Gio.ApplicationFlags.DEFAULT_FLAGS,
});

// The app's whole stylesheet: its own accent colour (Copper, the same as the web app's, white
// on it) and controls a finger taps at least 44 px high (the toolkit's rules). libadwaita
// draws buttons and fields lower than that.
const STYLE = `${accentCss('#9a4a12')}
.mixtura-target { min-height: 44px; min-width: 44px; }
`;

application.connect('activate', () => {
  const open = application.get_active_window();
  if (open) return open.present();
  addStyle(STYLE);

  const prefs = filePrefs(files);
  applyStyle(choiceOf(STYLES, prefs.get(PREFS.style)));
  const now = (): string => new Date().toISOString();
  const fetch = soupFetch(`DrinkBuilder/${__VERSION__}`);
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
  const session = createSession({
    store,
    seed: __SEED__,
    lang,
    now,
    newId: newUserId,
    prefs,
    names: { home: t.preferences.homeSpace, unnamed: t.preferences.unnamedSpace },
    adapter,
    isOnline,
  });
  const model = session.model();

  const nav = new Adw.NavigationView();
  const toasts = createToasts(nav);
  const window = new Adw.ApplicationWindow({
    application,
    title: t.appName,
    default_width: 420,
    default_height: 720,
    width_request: 360,
    height_request: 294,
    content: toasts.overlay,
  });
  window.connect('close-request', () => {
    session.stop();
    return false;
  });
  if (model === null) {
    // The built-in data is damaged: say so; there is nothing to show without it.
    const view = new Adw.ToolbarView({
      content: new Adw.StatusPage({ icon_name: 'dialog-error-symbolic', title: t.failure.seed }),
    });
    view.add_top_bar(new Adw.HeaderBar());
    nav.add(new Adw.NavigationPage({ title: t.appName, tag: 'drinks', child: view }));
    window.present();
    return;
  }

  /** The pages that are shown or under the shown one; each redraws on a change. */
  const pages = new Set<Page>();
  const ui: Ui = {
    session,
    model,
    t,
    prefs,
    now,
    nav,
    push(made) {
      pages.add(made);
      nav.push(made.page);
    },
    window,
    units: () => choiceOf(UNIT_SYSTEMS, prefs.get(PREFS.units)) as DisplaySystem,
    toast: toasts.toast,
    clearToast: toasts.clear,
  };

  const menu = installAppMenu(application, {
    window,
    labels: t.menu,
    showPreferences: () => showPreferences(ui, store, setup),
    report: { texts: feedback, appName: t.appName, app: REPORT_APP, version: __VERSION__, fetch },
    about: {
      comments: t.about.comments,
      support: t.support,
      // The recipes and ingredients are Bar Assistant's public data (MIT): its notice is shown.
      ...(model.attribution && {
        legal: { title: t.about.data, notice: model.attribution.notice },
      }),
    },
  });

  const list = drinksPage(ui, menu);
  pages.add(list);
  nav.add(list.page);
  nav.connect('popped', (_view: unknown, gone: unknown) => {
    for (const made of pages) if (made.page === gone) pages.delete(made);
  });
  session.subscribe(() => {
    for (const made of pages) made.update();
  });
  // The window came to the front or the network is back: read again and sync.
  window.connect('notify::is-active', () => {
    if (window.is_active) session.wake();
  });
  monitor.connect('network-changed', () => {
    if (isOnline()) session.wake();
  });
  window.present();
  // No text field has the focus when the window opens or a page is pushed, so no keyboard
  // covers the page.
  keepFocusOff(window, nav);
  void session.load();
});

exit(application.run([programArgs[0] ?? 'mixtura', ...programArgs.slice(1)]));

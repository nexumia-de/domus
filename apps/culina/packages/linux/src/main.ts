// The native app: GTK 4 and libadwaita on GJS, the same classics, amounts, steps and finder as
// the web app, from the same engine, built-in content and sync (docs/native-linux.md).
// The language module comes first: the web code reads the device's language when it loads.
import { deviceLang } from '@nexumia-de/gjs/language';
import Adw from 'gi://Adw?version=1';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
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
import { displayName, strings } from '@culina/app/core';
import { createCanBecome } from './can-become';
import { createCookingNow } from './cooking-now';
import { createFlavour } from './flavour';
import { PREFS, createSession } from './session';
import { textsDe, textsEn } from './strings';
import { withoutPeriod } from '@nexumia-de/gjs/periods';
import type { Page, Ui } from './ui/context';
import { idleTurns } from './ui/idle';
import { showPreferences } from './ui/preferences';
import { cookListPage } from './ui/cook-list-page';

declare const __APP_ID__: string;
declare const __VERSION__: string;
declare const __GITHUB_API__: string;
declare const __CONTENT__: unknown;
declare const __CATALOGUE__: unknown;
declare const __PAIRINGS__: string;
declare const __PAIRING_LINKS__: string;

installWebPlatform(randomBytes);

const lang = deviceLang();
const t = lang === 'de' ? textsDe : textsEn;
const feedback = lang === 'de' ? feedbackDe : feedbackEn;

// CULINA_DATA_DIR is for checks and screenshots: a folder of recorded data, never the person's.
const folder =
  GLib.getenv('CULINA_DATA_DIR') ?? GLib.build_filenamev([GLib.get_user_data_dir(), 'culina']);
const files = gioFiles(folder);
// CULINA_TODAY (YYYY-MM-DD) is for checks and screenshots: the day of the app's clock. A day that
// cannot be (month 13, day 0) is ignored, so a mistyped check sees the real day, not an empty line.
const asked = GLib.getenv('CULINA_TODAY');
const fixedToday =
  asked !== null && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(asked) ? asked : undefined;
const store = createFileStore(files);

/** This app in the issue forms' `app` field (docs/feedback.md). */
const REPORT_APP = "Cook's Workbench";

const application = new Adw.Application({
  application_id: __APP_ID__,
  flags: Gio.ApplicationFlags.DEFAULT_FLAGS,
});

// The app's whole stylesheet: its own accent colour (Beet, the same as the web app's, white on
// it) and controls a finger taps at least 44 px high (the toolkit's rules); Back and Next while
// cooking are 56 px.
const STYLE = `${accentCss('#a02b45')}
.culina-target { min-height: 44px; min-width: 44px; }
.culina-big { min-height: 56px; }
`;

application.connect('activate', () => {
  const open = application.get_active_window();
  if (open) return open.present();
  addStyle(STYLE);

  const prefs = filePrefs(files);
  applyStyle(choiceOf(STYLES, prefs.get(PREFS.style)));
  const now = (): string => new Date().toISOString();
  const today = (): string => {
    if (fixedToday !== undefined) return fixedToday;
    const d = new Date();
    const two = (n: number): string => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  };
  const fetch = soupFetch(`CooksNotebook/${__VERSION__}`);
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
    content: __CONTENT__,
    catalogue: __CATALOGUE__,
    lang,
    today,
    now,
    newId: () => `u-${crypto.randomUUID()}`,
    prefs,
    names: { home: t.preferences.homeSpace, unnamed: t.preferences.unnamedSpace },
    adapter,
    isOnline,
  });

  const nameOf = (id: string): string => {
    const entry = session.catalogue().get(id);
    return entry === undefined ? id : displayName(entry, lang);
  };
  const flavour = createFlavour({
    pairings: __PAIRINGS__,
    links: __PAIRING_LINKS__,
    catalogue: () => session.catalogue(),
    nameOf,
  });
  const cookingNow = createCookingNow({
    catalogue: () => session.catalogue(),
    flavour,
    lang,
    stages: strings.stages,
    prefs,
    meatFree: () => session.dishFilter().meatFree === true,
    stock: () => session.state().stock,
  });
  const canBecome = createCanBecome({
    session,
    lang,
    today,
    ...idleTurns(),
  });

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

  /** The pages that are shown or under the shown one; each redraws on a change. */
  const pages = new Set<Page>();
  const ui: Ui = {
    session,
    flavour,
    cookingNow,
    canBecome,
    t,
    s: strings,
    lang,
    prefs,
    now,
    nav,
    push(made) {
      pages.add(made);
      nav.push(made.page);
    },
    window,
    toast: (text, undo) => toasts.toast(withoutPeriod(text), undo),
    clearToast: toasts.clear,
    keepAwake(reason) {
      const cookie = application.inhibit(window, Gtk.ApplicationInhibitFlags.IDLE, reason);
      // A session without an inhibit service (Broadway) gives 0: there is nothing to undo.
      return () => (cookie > 0 ? application.uninhibit(cookie) : undefined);
    },
    nameOf,
  };

  const menu = installAppMenu(application, {
    window,
    labels: t.menu,
    showPreferences: () => showPreferences(ui, store, setup),
    report: { texts: feedback, appName: t.appName, app: REPORT_APP, version: __VERSION__, fetch },
    about: {
      comments: t.about.comments,
      support: t.support,
      // The data is not ours alone: its sources and licences are named here and on each dish.
      legal: { title: t.about.data, notice: t.about.dataNotice },
    },
  });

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

  const start = cookListPage(ui, menu);
  pages.add(start);
  nav.add(start.page);
  window.present();
  // No text field has the focus when the window opens or a page is pushed, so no keyboard
  // covers the page.
  keepFocusOff(window, nav);
  void session.open().then(() => session.load());
});

exit(application.run([programArgs[0] ?? 'culina', ...programArgs.slice(1)]));

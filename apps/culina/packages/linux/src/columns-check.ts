// Run inside GJS by scripts/interact-columns.mjs: the app's own page of every shipped dish, one after
// the other in one window, and for each a line with where its ingredient names stand (issue 174):
//   COLUMNS {"id":"…","width":360,"rows":[{"name":"Salt","amount":"½ tsp","x":118,"lines":1}, …]}
// `x` is the left edge of the name in the window, `lines` the lines of the amount beside it. The
// action `app.measure` starts it, once the window has its size; the last line is "COLUMNS done".
// CULINA_PORTIONS sets the portions.
import { deviceLang } from '@nexumia-de/gjs/language';
import Adw from 'gi://Adw?version=1';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import { createFileStore } from '@nexumia-de/hospes';
import { filePrefs, gioFiles, installWebPlatform, randomBytes } from '@nexumia-de/gjs';
import { displayName, setPortions, strings } from '@culina/app/core';
import { createFlavour } from './flavour';
import { createSession } from './session';
import { textsDe, textsEn } from './strings';
import { dishPage } from './ui/dish-page';
import type { Ui } from './ui/context';

declare const __CONTENT__: unknown;
declare const __CATALOGUE__: unknown;
declare const __PAIRINGS__: string;
declare const __PAIRING_LINKS__: string;

/* eslint-disable @typescript-eslint/no-explicit-any */
// GJS's own `print`; the DOM types know another `print`.
const { print } = globalThis as unknown as { print: (text: string) => void };
installWebPlatform(randomBytes);
const lang = deviceLang();
const files = gioFiles(GLib.getenv('CULINA_DATA_DIR') ?? '');
const prefs = filePrefs(files);
const now = (): string => new Date().toISOString();
const app = new Adw.Application({ application_id: 'de.nexumia.CulinaColumnsCheck' });

/** Every widget under `widget`, from top to bottom. */
function* under(widget: any): Generator<any> {
  for (let c = widget.get_first_child(); c !== null; c = c.get_next_sibling()) {
    yield c;
    yield* under(c);
  }
}

app.connect('activate', () => {
  const session = createSession({
    store: createFileStore(files),
    content: __CONTENT__,
    catalogue: __CATALOGUE__,
    lang,
    today: () => now().slice(0, 10),
    now,
    newId: () => `u-${crypto.randomUUID()}`,
    prefs,
    names: { home: '', unnamed: '' },
    adapter: () => undefined as never,
    isOnline: () => false,
  });
  const window = new Adw.ApplicationWindow({
    application: app,
    default_width: 360,
    default_height: 720,
  });
  const nameOf = (id: string): string => {
    const entry = session.catalogue().get(id);
    return entry === undefined ? id : displayName(entry, lang);
  };
  // What a dish page reads when it is drawn; nothing here is tapped.
  const ui = {
    session,
    flavour: createFlavour({
      pairings: __PAIRINGS__,
      links: __PAIRING_LINKS__,
      catalogue: () => session.catalogue(),
      nameOf,
    }),
    t: lang === 'de' ? textsDe : textsEn,
    s: strings,
    lang,
    prefs,
    now,
    window,
    nameOf,
  } as unknown as Ui;

  const measure = (id: string, page: any): void => {
    const rows = [];
    for (const row of under(page)) {
      if (!(row instanceof Adw.ActionRow)) continue;
      const labels = [...under(row)].filter((w) => w instanceof Gtk.Label);
      // The number of a step in the method is dimmed.
      const amount = labels.find((l) => l.has_css_class('heading') && !l.has_css_class('dimmed'));
      const name = labels.find((l) => l.has_css_class('title'));
      if (amount === undefined || name === undefined) continue;
      const [, bounds] = name.compute_bounds(window);
      rows.push({
        name: name.get_label(),
        amount: amount.get_label(),
        x: Math.round(bounds.origin.x),
        lines: amount.get_layout().get_line_count(),
      });
    }
    print(`COLUMNS ${JSON.stringify({ id, width: window.get_width(), rows })}`);
  };

  const measureAll = (): void => {
    const ids = session.dishes({}).map((dish) => dish.id);
    const next = (): void => {
      const id = ids.shift();
      if (id === undefined) return print('COLUMNS done');
      setPortions(id, Number(GLib.getenv('CULINA_PORTIONS') ?? '2'));
      const { page } = dishPage(ui, id);
      window.set_content(page);
      // Two frames later the page has its sizes.
      let frames = 0;
      window.add_tick_callback(() => {
        if (++frames < 3) return GLib.SOURCE_CONTINUE;
        measure(id, page);
        next();
        return GLib.SOURCE_REMOVE;
      });
    };
    next();
  };
  const action = new Gio.SimpleAction({ name: 'measure' });
  action.connect('activate', () => {
    void session.open().then(async () => {
      await session.load();
      measureAll();
    });
  });
  app.add_action(action);
  // A header bar to double-click: the driver makes the window fill the screen by it.
  const start = new Adw.ToolbarView();
  start.add_top_bar(new Adw.HeaderBar());
  window.set_content(start);
  window.present();
});
app.run([]);

// Run inside GJS by tooling/interact-messages.mjs: a small window whose preferences dialog has
// the real Join a Space and Spaces groups, with a store in memory and no network. It prints what
// the driver reads, one line of JSON on every change:
//   STATE {"focus": <title of the focused field | null>, "marked": [<titles of fields in error>],
//          "focusInView", "atField": [{"text", "cut", "lines", "inView"}], "toasts": [{"text", "cut", "lines", "ink"}], "fields": {<title>: [x, y]},
//          "apply": {<title>: [x, y]}, "button": {<label>: [x, y]}, "spaces": <count>}
// `cut`: the label does not show its whole text (it ends in "…" or is clipped). `ink`: per line
// of the text the box its letters fill in the window, [left, top, right, bottom]. The positions are the
// middles of the visible fields, apply buttons and buttons in the window. `app.paste-link` puts
// an invitation without access into the join group's first field, `app.long-toast` says a text of
// two sentences with an Undo in the window's toast, which says a short one, `app.long-word` one
// whose first word is longer than a line, `app.next-toast` the next of some texts of about one
// line, each a little longer than the one before.
import Adw from 'gi://Adw?version=1';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Graphene from 'gi://Graphene';
import Gtk from 'gi://Gtk?version=4.0';
import Pango from 'gi://Pango';
import {
  createMemoryStore,
  inviteUrl,
  newSecret,
  type GithubConnectionResult,
  type SpaceView,
} from '@nexumia-de/hospes';
import { INVITE_FORMAT, INVITE_VERSION } from '@nexumia-de/materia';
import { joinGroup } from './join-group';
import { randomBytes } from './random';
import { spacesGroup, type SpacesHost } from './spaces';
import { installWebPlatform } from './subtle';
import { sharedDe, sharedEn } from './texts';
import { createToasts } from './toasts';

/* eslint-disable @typescript-eslint/no-explicit-any */
installWebPlatform(randomBytes);
// GJS's own `print`; the DOM types know another `print`.
const { print } = globalThis as unknown as { print: (text: string) => void };
const texts = GLib.getenv('LANGUAGE') === 'de' ? sharedDe : sharedEn;
const link = inviteUrl('https://domus.example/', {
  format: INVITE_FORMAT,
  version: INVITE_VERSION,
  secret: newSecret(),
  name: 'Household',
  storage: { type: 'github', address: 'me/household' },
});
const app = new Adw.Application({ application_id: 'de.nexumia.MessagesCheck' });

const walk = (widget: any, see: (child: any) => void): void => {
  for (let c = widget.get_first_child(); c !== null; c = c.get_next_sibling()) {
    if (!c.get_mapped()) continue;
    see(c);
    walk(c, see);
  }
};

app.connect('activate', () => {
  const window = new Adw.ApplicationWindow({ application: app, default_width: 360 });
  const view = new Adw.ToolbarView({ content: new Gtk.Box() });
  view.add_top_bar(new Adw.HeaderBar());
  const nav = new Adw.NavigationView();
  nav.add(new Adw.NavigationPage({ title: 'Check', child: view }));
  const toasts = createToasts(nav);
  window.set_content(toasts.overlay);

  const store = createMemoryStore();
  let spaces = 0;
  const host: SpacesHost = {
    state: () => ({ spaces: [] as SpaceView[] }),
    choose: async () => undefined,
    wake: () => void store.listSpaces().then((all) => (spaces = all.length)),
  };
  const dialog = new Adw.PreferencesDialog();
  const page = new Adw.PreferencesPage();
  const setup = {
    store,
    now: () => new Date().toISOString(),
    adapter: () => {
      throw new RangeError('no storage in this check');
    },
    // The look at the repository fails, so the form ends in the longest message. With the token
    // "slow" it takes 3 s and finds a token that may only read.
    testGithub: async (_repository: string, token: string): Promise<GithubConnectionResult> => {
      if (token !== 'slow') return { state: 'unauthorised' };
      await new Promise((done) => setTimeout(done, 3000));
      return { state: 'reachable', private: true, canWrite: false, empty: false };
    },
  };
  const shared = { host, store, texts, dialog, toast: toasts.toast };
  page.add(
    spacesGroup({
      ...shared,
      clearToast: toasts.clear,
      setup,
      intro: '',
      subtitle: () => '',
      targetClass: 'target',
    }),
  );
  page.add(joinGroup(shared));
  dialog.add(page);

  const middle = (widget: any): number[] => {
    const at = new Graphene.Point({ x: widget.get_width() / 2, y: widget.get_height() / 2 });
    const [, p] = widget.compute_point(window, at);
    return [Math.round(p.x), Math.round(p.y)];
  };
  /** Whether the text is drawn beyond the label, or the label beyond the widget around it. */
  const clipped = (label: any): boolean => {
    const [width, height] = label.get_layout().get_pixel_size();
    const around = label.get_parent();
    const [, box] = label.compute_bounds(around);
    return (
      width > around.get_width() ||
      height > around.get_height() ||
      box.origin.x < 0 ||
      box.origin.x + box.size.width > around.get_width() + 1
    );
  };
  const textOf = (label: any) => ({
    text: label.get_text() as string,
    cut: label.get_layout().is_ellipsized() || clipped(label),
    lines: label.get_layout().get_line_count() as number,
  });
  /** The box in the window that the letters of each line fill: [left, top, right, bottom]. */
  const inkOf = (label: any): number[][] => {
    const [x, y] = label.get_layout_offsets();
    const [, at] = label.compute_point(window, new Graphene.Point({ x, y }));
    const boxes: number[][] = [];
    const lines = label.get_layout().get_iter();
    do {
      const [ink] = lines.get_line_extents();
      boxes.push([
        Math.floor(at.x + ink.x / Pango.SCALE),
        Math.floor(at.y + ink.y / Pango.SCALE),
        Math.ceil(at.x + (ink.x + ink.width) / Pango.SCALE),
        Math.ceil(at.y + (ink.y + ink.height) / Pango.SCALE),
      ]);
    } while (lines.next_line());
    return boxes;
  };
  /** Whether the widget is wholly inside the part of its scrolling page that shows. */
  const inView = (widget: any): boolean => {
    const page = widget.get_ancestor(Gtk.ScrolledWindow);
    const [, box] = widget.compute_bounds(page);
    return box.origin.y >= 0 && box.origin.y + box.size.height <= page.get_height();
  };
  const look = (): string => {
    const fields: Record<string, number[]> = {};
    const apply: Record<string, number[]> = {};
    const button: Record<string, number[]> = {};
    const marked: string[] = [];
    type Shown = { text: string; cut: boolean; lines: number };
    const shown: (Shown & { ink: number[][] })[] = [];
    const atField: (Shown & { inView: boolean })[] = [];
    walk(window, (w) => {
      if (w instanceof Adw.EntryRow) {
        fields[w.get_title()] = middle(w);
        if (w.has_css_class('error')) marked.push(w.get_title());
      } else if (w instanceof Adw.ActionRow && w.get_activatable()) {
        button[w.get_title()] = middle(w);
      } else if (w instanceof Gtk.Button) {
        const row = w.get_ancestor(Adw.EntryRow);
        if (row !== null && w.has_css_class('suggested-action')) {
          apply[row.get_title()] = middle(w);
        } else if (w.get_label()) {
          button[w.get_label()] = middle(w);
        } else if (w.has_css_class('back')) {
          button['back'] = middle(w);
        }
      } else if (w instanceof Gtk.Label && w.has_css_class('error')) {
        if (w.get_text() !== '') atField.push({ ...textOf(w), inView: inView(w) });
      } else if (w instanceof Gtk.Label && w.get_ancestor(Adw.ToastOverlay) !== null) {
        for (let up = w.get_parent(); up !== null; up = up.get_parent()) {
          if (up.get_css_name() !== 'toast') continue;
          if (w.get_text() !== '') shown.push({ ...textOf(w), ink: inkOf(w) });
          break;
        }
      }
    });
    const focused = window.get_focus()?.get_ancestor(Adw.EntryRow) ?? null;
    const focus = focused === null ? null : focused.get_title();
    const focusInView = focused !== null && inView(focused);
    return JSON.stringify({
      focus,
      focusInView,
      marked,
      atField,
      toasts: shown,
      fields,
      apply,
      button,
      spaces,
    });
  };

  const action = (name: string, run: () => void): void => {
    const made = new Gio.SimpleAction({ name });
    made.connect('activate', run);
    app.add_action(made);
  };
  action('preferences', () => dialog.present(window));
  const [long, undo, short] =
    GLib.getenv('LANGUAGE') === 'de'
      ? ['3 auf die Einkaufsliste gesetzt. 2 standen schon darauf.', 'Rückgängig', 'Erledigt']
      : ['Put 3 on the shopping list. 2 were on it already.', 'Undo', 'Done'];
  action('long-toast', () => toasts.toast(long, { label: undo, run: () => toasts.toast(short) }));
  action('long-word', () =>
    toasts.toast('Sonnenblumenkernbrotbackmischung: 1', { label: undo, run: () => undefined }),
  );
  const lengths =
    GLib.getenv('LANGUAGE') === 'de'
      ? [
          'Milch entfernt',
          'Tomaten entfernt',
          '1 Markierung entfernt',
          '14 Markierungen entfernt',
          'Passierte Tomaten entfernt',
          'Kichererbsen im Glas entfernt',
          'Getrocknete Tomaten in Olivenöl entfernt',
        ]
      : [
          'Cleared 1 mark',
          'Removed oat drink',
          'Removed tinned tomatoes',
          'Removed chickpeas in a jar',
          'Removed sun-dried tomatoes',
          'Removed sun-dried tomatoes in oil',
          'Removed sun-dried tomatoes in a jar of olive oil',
        ];
  action('next-toast', () =>
    toasts.toast(lengths.shift() ?? short, { label: undo, run: () => undefined }),
  );
  action('paste-link', () => {
    walk(window, (w) => {
      if (w instanceof Adw.EntryRow && w.get_title() === texts.join.link) {
        w.set_text(link);
      }
    });
  });

  window.present();
  let last = '';
  GLib.timeout_add(GLib.PRIORITY_DEFAULT, 60, () => {
    const now = look();
    if (now !== last) print(`STATE ${now}`);
    last = now;
    return GLib.SOURCE_CONTINUE;
  });
});
app.run([]);

// Run inside GJS by tooling/interact-toasts.mjs: a window with `createToasts` whose pages have
// bottom bars of other heights. It prints what the driver reads, one line on every change:
//   STATE {"page": <title>, "bar": <height of its bottom bar>, "gap": <px between the toast and
//          the bar, or the window's edge; null without a toast>}
// Actions: `app.toast`, `app.none`, `app.low` and `app.high` (push a page without a bar, with a
// low one, with a high one), `app.grow` (the shown page's bar gets 40 px higher), `app.back`.
import Adw from 'gi://Adw?version=1';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import { TOAST_ROOM } from './toast-place';
import { createToasts } from './toasts';

/* eslint-disable @typescript-eslint/no-explicit-any */
// GJS's own `print`; the DOM types know another `print`.
const { print } = globalThis as unknown as { print: (text: string) => void };
const app = new Adw.Application({ application_id: 'de.nexumia.ToastsCheck' });

/** The bottom bars by page title. */
const bars = new Map<string, any>();

/** A page with a scrolling column, as the apps have, and a bottom bar of about `bar` px. */
const pageOf = (title: string, bar: number): any => {
  const body = new Gtk.Box({
    orientation: Gtk.Orientation.VERTICAL,
    css_classes: [TOAST_ROOM],
  });
  const list = new Gtk.ListBox({ css_classes: ['boxed-list'] });
  for (let i = 0; i < 20; i++) list.append(new Adw.ActionRow({ title: `Row ${i}` }));
  body.append(list);
  const scrolled = new Gtk.ScrolledWindow({
    hscrollbar_policy: Gtk.PolicyType.NEVER,
    vexpand: true,
    child: new Adw.Clamp({ maximum_size: 600, child: body }),
  });
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(new Adw.HeaderBar());
  if (bar > 0) {
    const button = new Gtk.Button({ label: title, height_request: bar });
    bars.set(title, button);
    view.add_bottom_bar(button);
  }
  return new Adw.NavigationPage({ title, child: view });
};

app.connect('activate', () => {
  const window = new Adw.ApplicationWindow({ application: app, default_width: 360 });
  const nav = new Adw.NavigationView();
  nav.add(pageOf('Start', 60));
  const toasts = createToasts(nav);
  window.set_content(toasts.overlay);

  const actions: Record<string, () => void> = {
    toast: () => toasts.toast('Said', { label: 'Undo', run: () => undefined }),
    none: () => nav.push(pageOf('None', 0)),
    low: () => nav.push(pageOf('Low', 60)),
    high: () => nav.push(pageOf('High', 120)),
    grow: () => {
      const bar = bars.get(nav.get_visible_page().get_title());
      bar.height_request += 40;
    },
    back: () => nav.pop(),
  };
  for (const [name, run] of Object.entries(actions)) {
    const action = new Gio.SimpleAction({ name });
    action.connect('activate', run);
    app.add_action(action);
  }

  const look = (): string => {
    const page = nav.get_visible_page();
    const bar: number = page.get_child().get_bottom_bar_height();
    let gap: number | null = null;
    for (let c = toasts.overlay.get_first_child(); c !== null; c = c.get_next_sibling()) {
      if (c.get_css_name() !== 'toast') continue;
      const [, box] = c.compute_bounds(toasts.overlay);
      gap = Math.round(toasts.overlay.get_height() - bar - box.origin.y - box.size.height);
    }
    return JSON.stringify({ page: page.get_title(), bar, gap });
  };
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

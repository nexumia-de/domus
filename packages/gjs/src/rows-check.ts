// Run inside GJS by tooling/interact-rows.mjs: a window with one long list of text fields, made
// through `editOnTap` (or, with ROWS_CHECK_PLAIN=1, as plain rows: the control). It prints what
// the driver reads, one line on every change:
//   STATE scroll=<px> focus=<field number | none>
//   TOUCH <ms since the list last scrolled>   (at every touch that begins, seen by the window)
// `app.unfocus` takes the focus off, so a step can start from no focused field.
import Adw from 'gi://Adw?version=1';
import Gdk from 'gi://Gdk?version=4.0';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import { editOnTap } from './rows';

/* eslint-disable @typescript-eslint/no-explicit-any */
// GJS's own `print`; the DOM types know another `print`.
const { print } = globalThis as unknown as { print: (text: string) => void };
const plain = GLib.getenv('ROWS_CHECK_PLAIN') === '1';
const app = new Adw.Application({ application_id: 'de.nexumia.RowsCheck' });

app.connect('activate', () => {
  const window = new Adw.ApplicationWindow({ application: app, default_width: 360 });
  const page = new Adw.PreferencesPage();
  const group = new Adw.PreferencesGroup({ title: 'Fields' });
  const rows: any[] = [];
  for (let i = 0; i < 30; i++) {
    const row = new Adw.EntryRow({ title: `Field ${i}`, text: `Some longer text ${i}` });
    rows.push(row);
    group.add(plain ? row : editOnTap(row));
  }
  page.add(group);
  const view = new Adw.ToolbarView({ content: page });
  view.add_top_bar(new Adw.HeaderBar());
  window.set_content(view);

  let scrolled: any = null;
  const find = (widget: any): void => {
    for (let c = widget.get_first_child(); c !== null; c = c.get_next_sibling()) {
      if (c instanceof Gtk.ScrolledWindow) scrolled = c;
      find(c);
    }
  };
  find(page);
  const adjustment = scrolled.get_vadjustment();
  let movedAt = 0;
  adjustment.connect('value-changed', () => (movedAt = GLib.get_monotonic_time()));

  const touches = new Gtk.EventControllerLegacy({
    propagation_phase: Gtk.PropagationPhase.CAPTURE,
  });
  touches.connect('event', (_controller: unknown, event: any) => {
    if (event.get_event_type() === Gdk.EventType.TOUCH_BEGIN) {
      print(`TOUCH ${Math.round((GLib.get_monotonic_time() - movedAt) / 1000)}`);
    }
    return false;
  });
  window.add_controller(touches);

  const unfocus = new Gio.SimpleAction({ name: 'unfocus' });
  unfocus.connect('activate', () => window.set_focus(null));
  app.add_action(unfocus);

  window.present();
  window.set_focus(null);
  let last = '';
  GLib.timeout_add(GLib.PRIORITY_DEFAULT, 40, () => {
    const focus = window.get_focus();
    const row = focus === null ? null : focus.get_ancestor(Adw.EntryRow);
    const at = rows.indexOf(row);
    const now = `scroll=${Math.round(adjustment.get_value())} focus=${at < 0 ? 'none' : at}`;
    if (now !== last) print(`STATE ${now}`);
    last = now;
    return GLib.SOURCE_CONTINUE;
  });
});
app.run([]);

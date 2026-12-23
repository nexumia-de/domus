// The page that sets the staples up or changes them (the web app's #/stock/staples), pushed from "Without
// shopping" in the filter, from Stock and from "Your staples". The web app's preselection starts
// ticked on a first visit, later the staples that are set up; a search in the bottom bar finds others.
// Ticks are a draft: "Save" writes them in one change, goes back and offers one Undo for the whole.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { barButton, clear, column, text, titled, type Page, type Ui } from './context';

/** Rows drawn for a search: hundreds would slow a phone. */
const LIMIT = 40;

/* eslint-disable @typescript-eslint/no-explicit-any */
export function staplesSetupPage(ui: Ui): Page {
  const { session, t } = ui;
  const s = ui.s.stock;
  const first = session.staples.now().length === 0;
  const title = first ? s.staplesOfferGo : s.staplesEdit;
  const head = titled(title);
  const { scrolled, body } = column();
  const search = new Gtk.SearchEntry({
    hexpand: true,
    placeholder_text: s.staplesAddHeading,
    css_classes: ['culina-target'],
  });
  search.update_property([Gtk.AccessibleProperty.LABEL], [s.staplesAddHeading]);
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(head.header);
  const bar = new Gtk.Box({ spacing: 6, css_classes: ['toolbar'] });
  const save = barButton(s.save, true, () => void keep());
  save.set_hexpand(false);
  save.update_property([Gtk.AccessibleProperty.LABEL], [s.staplesSave]);
  bar.append(search);
  bar.append(save);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));
  const page = new Adw.NavigationPage({ title, tag: 'staples-setup', child: view });

  /** The draft, and the space it was started for: another space has staples of its own. */
  let spaceId: string | undefined;
  let offered: string[] = [];
  let chosen = new Set<string>();

  async function keep(): Promise<void> {
    save.set_sensitive(false);
    const takeBack = await session.staples.save(
      [...chosen],
      offered.filter((id) => !chosen.has(id)),
    );
    save.set_sensitive(true);
    if (takeBack === undefined) return ui.toast(t.failure.write);
    if (ui.nav.get_visible_page() === page) ui.nav.pop();
    ui.toast(s.saved, {
      label: s.undo,
      // What changed shows on the page underneath; only a failure is said, as on the web.
      run: () => void takeBack().then((ok) => (ok ? undefined : ui.toast(t.failure.write))),
    });
  }

  function row(id: string, name: string, alias?: string): any {
    const box = new Gtk.CheckButton({ active: chosen.has(id), valign: Gtk.Align.CENTER });
    box.update_property([Gtk.AccessibleProperty.LABEL], [name]);
    const line = new Adw.ActionRow({
      use_markup: false,
      activatable: true,
      title_lines: 0,
      css_classes: ['culina-target'],
    });
    line.set_title(name);
    if (alias !== undefined) line.set_subtitle(ui.s.cook.startFoundThrough(alias));
    line.add_prefix(box);
    line.set_activatable_widget(box);
    box.connect('toggled', () => {
      if (!box.get_active()) return void chosen.delete(id);
      chosen.add(id);
      if (search.get_text().trim() === '') return;
      // Found by the search: at the top of the list, where it shows, and on to the next word. The
      // field takes the focus before the row goes, or GTK would hand it to a row further down.
      offered = [id, ...offered.filter((other) => other !== id)];
      search.grab_focus();
      search.set_text('');
      draw();
      scrolled.get_vadjustment().set_value(0);
    });
    return line;
  }

  function draw(): void {
    clear(body);
    const query = search.get_text().trim();
    const group = new Adw.PreferencesGroup();
    if (query === '') {
      body.append(text(s.staplesIntro, 'dimmed'));
      if (first) body.append(text(s.staplesJudgement, 'dimmed'));
      for (const id of offered) group.add(row(id, ui.nameOf(id)));
      body.append(group);
      return;
    }
    const found = session.staples.find(query);
    for (const { id, name, alias } of found.slice(0, LIMIT)) group.add(row(id, name, alias));
    body.append(found.length === 0 ? text(t.stock.none, 'dimmed') : group);
    if (found.length > LIMIT) body.append(text(t.stock.more(found.length - LIMIT), 'dimmed'));
  }

  function update(): void {
    const { phase, space } = session.state();
    bar.set_sensitive(phase === 'ready');
    if (phase !== 'ready' || space?.id === spaceId) return;
    spaceId = space?.id;
    const start = session.staples.start();
    offered = start.offered;
    chosen = new Set(start.chosen);
    draw();
  }
  search.connect('search-changed', draw);
  update();
  return { page, update };
}

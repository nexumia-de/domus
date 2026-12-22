// "Cooking now", pushed from Cook (the web app's #/cook/now, docs/behaviour.md#cooking-now): tick
// what is in the pan and see every ingredient ranked by how well it fits. Top to bottom: the pan
// (a row per ingredient, in the order it goes in, each to take out with Undo; "Start over" with
// Undo), what it may still need (closed), the quiet lines, what fits in sections; the search is in
// the bottom bar, as on the stock page. Nothing ticked here is written to the stock. What is shown
// is `ui.cookingNow` (src/cooking-now.ts): nothing is ranked here.
import Adw from 'gi://Adw?version=1';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import {
  COOKING_PAGE,
  SECTIONS,
  SECTION_MORE,
  SECTION_ROWS,
  needText,
  needsSummary,
  type TasteView,
} from '@culina/app/core';
import { clear, column, text, titled, type Page, type Ui } from './context';
import { cookingList, type ListShown } from './cooking-list';

const fresh = (): ListShown => ({
  sections: Object.fromEntries(SECTIONS.map((s) => [s, SECTION_ROWS])) as ListShown['sections'],
  plain: COOKING_PAGE,
});

/* eslint-disable @typescript-eslint/no-explicit-any */
export function cookingNowPage(ui: Ui): Page {
  const { cookingNow, s } = ui;
  const t = s.cooking;
  const head = titled(t.title);
  const { scrolled, body } = column();
  const search = new Gtk.SearchEntry({
    hexpand: true,
    placeholder_text: t.searchLabel,
    css_classes: ['culina-target'],
  });
  search.update_property([Gtk.AccessibleProperty.LABEL], [t.searchLabel]);
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(head.header);
  const bar = new Gtk.Box({ spacing: 6, css_classes: ['toolbar'] });
  bar.append(search);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));
  const page = new Adw.NavigationPage({ title: t.title, tag: 'cooking-now', child: view });

  let shown = fresh();
  /** "What it may still need" stays open across a redraw once opened. */
  let needsOpen = false;
  let drawn = '';

  const draw = (force = false): void => {
    const query = search.get_text();
    const now = cookingNow.view(query);
    readData();
    const signature = JSON.stringify([query, now, shown, ui.session.dishFilter().meatFree]);
    if (!force && signature === drawn) return;
    drawn = signature;
    clear(body);
    body.append(text(t.intro, 'dimmed'));
    body.append(panGroup(now.pan));
    if (now.needs !== undefined) body.append(needsGroup(now.needs));
    const notes: string[] = [];
    if (now.meatFree !== undefined)
      notes.push(
        [
          t.filterOn,
          ...(now.meatFree.unknown > 0 ? [t.filterUnknown(now.meatFree.unknown)] : []),
          t.filterWhere,
        ].join(' '),
      );
    if (now.note === 'empty-pan') notes.push(t.listEmptyPan);
    else if (now.note === 'loading') notes.push(s.pairing.loading);
    else if (now.note === 'not-loaded') notes.push(s.pairing.notLoaded);
    else if (now.note === 'unknown') notes.push(t.panUnknown);
    for (const note of notes) body.append(text(note, 'dimmed'));
    const list = cookingList(ui, now.rows, now.ranked, shown, {
      add,
      more: (which) => {
        if (which === 'plain') shown = { ...shown, plain: shown.plain + COOKING_PAGE };
        else
          shown = {
            ...shown,
            sections: { ...shown.sections, [which]: shown.sections[which] + SECTION_MORE },
          };
        draw();
      },
    });
    for (const part of list) body.append(part);
    if (now.rows.length === 0 && query.trim() !== '') body.append(text(t.noMatch, 'dimmed'));
    const foot = [
      ...(now.grouped ? [t.grouped] : []),
      t.basis,
      s.pairing.limits,
      `${s.pairing.source} ${s.pairing.links}`,
      s.stages.basis,
    ];
    for (const line of foot) body.append(text(line, 'dimmed', 'caption'));
  };

  function panGroup(pan: readonly { id: string; name: string }[]): any {
    const group = new Adw.PreferencesGroup({
      title: t.panHeading,
      description: pan.length === 0 ? t.panEmpty : pan.length > 1 ? t.panOrder : '',
    });
    if (pan.length > 0) {
      const over = new Gtk.Button({
        label: t.startOver,
        valign: Gtk.Align.CENTER,
        css_classes: ['flat', 'culina-target'],
      });
      over.connect('clicked', startOver);
      group.set_header_suffix(over);
    }
    for (const line of pan) {
      const row = new Adw.ActionRow({ use_markup: false, css_classes: ['culina-target'] });
      row.set_title(line.name);
      const remove = new Gtk.Button({
        icon_name: 'list-remove-symbolic',
        tooltip_text: t.remove(line.name),
        valign: Gtk.Align.CENTER,
        css_classes: ['flat', 'circular', 'culina-target'],
      });
      remove.update_property([Gtk.AccessibleProperty.LABEL], [t.remove(line.name)]);
      remove.connect('clicked', () => take(line.id, line.name));
      row.add_suffix(remove);
      group.add(row);
    }
    return group;
  }

  function needsGroup(needs: TasteView): any {
    const words = s.taste;
    const group = new Adw.PreferencesGroup();
    const fold = new Adw.ExpanderRow({
      title: words.heading,
      subtitle: needsSummary(needs, words),
      use_markup: false,
      expanded: needsOpen,
    });
    fold.connect('notify::expanded', () => (needsOpen = fold.get_expanded()));
    const line = (label: string, dimmed = false): void => {
      const row = new Adw.ActionRow({ use_markup: false, title_lines: 0 });
      row.set_title(label);
      if (dimmed) row.add_css_class('dimmed');
      fold.add_row(row);
    };
    if (needs.needs.length === 0) line(words.covered);
    for (const need of needs.needs) line(needText(need, words));
    if (needs.unknown.length > 0) line(words.unknown(needs.unknown.join(', ')), true);
    if (ui.session.dishFilter().meatFree === true)
      line(`${words.filter} ${words.filterLeftOut}`, true);
    if (needs.measured.length > 0) line(words.measured(needs.measured.join(', ')), true);
    line(`${needs.measured.length > 0 ? words.basisRest : words.basis} ${words.presence}`, true);
    group.add(fold);
    return group;
  }

  /**
   * The flavour data is read once the page shows the pan, after the page is drawn: the table ranks
   * until then. Asked on every draw, as a kept pan shows only once the catalogue is read.
   */
  let reading = false;
  function readData(): void {
    if (reading || ui.flavour.isRead() || cookingNow.pan().length === 0) return;
    reading = true;
    GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
      ui.flavour.loaded();
      reading = false;
      draw();
      return GLib.SOURCE_REMOVE;
    });
  }

  function add(id: string): void {
    cookingNow.add(id);
    shown = fresh();
    // A found ingredient is in the pan: the search is done, the whole ranking shows what fits now.
    // Clearing it draws the page (search-changed); quiet while the text is set.
    quiet = true;
    search.set_text('');
    quiet = false;
    draw();
    // The ranking is new: back to the top, where the pan shows what was added.
    scrolled.get_vadjustment().set_value(0);
  }
  function take(id: string, name: string): void {
    const index = cookingNow.remove(id);
    draw();
    ui.toast(t.removed(name), {
      label: t.undo,
      run: () => {
        cookingNow.restore(id, index);
        draw();
      },
    });
  }
  function startOver(): void {
    const before = cookingNow.startOver();
    shown = fresh();
    draw();
    ui.toast(t.startedOver, {
      label: t.undo,
      run: () => {
        cookingNow.undoStartOver(before);
        draw();
      },
    });
  }

  let quiet = false;
  search.connect('search-changed', () => {
    if (quiet) return;
    shown = fresh();
    draw();
  });
  draw(true);
  return { page, update: () => draw() };
}

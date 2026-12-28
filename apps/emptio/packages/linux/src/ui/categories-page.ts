// The categories of the shown space: a switch shows or hides a starting one, the pencil edits
// the name in place, an own one can be removed, and a new one added.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { TOAST_ROOM } from '@nexumia-de/gjs';
import {
  addCategory,
  categoriesOf,
  removeCategory,
  renameCategory,
  setCategoryHidden,
  type Category,
} from '@emptio/app/core';
import type { Page, Ui } from './context';
import { editInPlace, keepScroll } from './edit-in-place';
import { wordsPage } from './words-page';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function categoriesPage(ui: Ui): Page {
  const { app, t, n } = ui;
  const view = new Adw.ToolbarView();
  view.add_top_bar(new Adw.HeaderBar());
  const page = new Adw.NavigationPage({ title: t.categories.title, child: view });
  const body = new Gtk.Box({
    orientation: Gtk.Orientation.VERTICAL,
    spacing: 18,
    margin_top: 12,
    margin_bottom: 24,
    margin_start: 12,
    margin_end: 12,
    css_classes: [TOAST_ROOM],
  });
  view.set_content(
    new Gtk.ScrolledWindow({
      hscrollbar_policy: Gtk.PolicyType.NEVER,
      child: new Adw.Clamp({ maximum_size: 600, child: body }),
    }),
  );
  const failed = (done: unknown): void => {
    if (done === undefined) ui.toast(t.failure.write);
  };

  function hideSwitch(category: Category): any {
    const shown = new Gtk.Switch({
      active: !category.hidden,
      valign: Gtk.Align.CENTER,
      tooltip_text: category.hidden ? t.categories.show : t.categories.hide,
    });
    shown.update_property([Gtk.AccessibleProperty.LABEL], [t.categories.shownOf(category.name)]);
    shown.connect('notify::active', () => {
      const hidden = !shown.get_active();
      void app
        .act((deps, spaceId) =>
          setCategoryHidden(deps, spaceId, category.id, hidden).then(() => true),
        )
        .then(failed);
    });
    return shown;
  }

  function removeButton(category: Category): any {
    const remove = new Gtk.Button({
      icon_name: 'user-trash-symbolic',
      valign: Gtk.Align.CENTER,
      tooltip_text: t.categories.remove,
      css_classes: ['flat', 'emptio-target'],
    });
    remove.update_property(
      [Gtk.AccessibleProperty.LABEL],
      [`${category.name}: ${t.categories.remove}`],
    );
    remove.connect('clicked', () => {
      void app
        .act((deps, spaceId) => removeCategory(deps, spaceId, category.id).then(() => true))
        .then((done) => {
          if (done === undefined) return ui.toast(t.failure.write);
          ui.toast(t.categories.removed(category.name));
        });
    });
    return remove;
  }

  function row(category: Category): any {
    // A plain row: a drag that starts on it scrolls the list. Only the pencil makes the name a
    // field (issue 162).
    const line = new Adw.ActionRow({
      title: category.name,
      use_markup: false,
      subtitle: category.hidden ? n.categories.hidden : '',
    });
    const pencil = new Gtk.Button({
      icon_name: 'document-edit-symbolic',
      valign: Gtk.Align.CENTER,
      tooltip_text: t.categories.rename,
      css_classes: ['flat', 'emptio-target'],
    });
    pencil.update_property(
      [Gtk.AccessibleProperty.LABEL],
      [`${category.name}: ${t.categories.rename}`],
    );
    pencil.connect('clicked', () => {
      const field = new Adw.EntryRow({
        title: t.entry.name,
        text: category.name,
        show_apply_button: true,
      });
      editInPlace(
        line,
        field,
        (text) => {
          void app
            .act((deps, spaceId) =>
              renameCategory(deps, spaceId, category.id, text, category.starting).then(() => true),
            )
            .then(failed);
        },
        pencil,
      );
    });
    // A starting category can be hidden, an own one removed; the last one neither.
    const own: any[] = [];
    if (category.id !== 'other') {
      own.push(category.starting ? hideSwitch(category) : removeButton(category));
    }
    // Last, so the pencils of all rows are one column.
    own.push(pencil);
    for (const control of own) line.add_suffix(control);
    controls.set(category.id, own);
    return line;
  }

  /** Each row's switch or remove button and its pencil, by category, in the order shown. */
  const controls = new Map<string, any[]>();
  /** The row that adds a category. */
  let addRow: any;
  /** Where the focus was before the rows are made again. */
  type Focused = { id: string; row: number; at: number } | 'add';
  let shown = '';
  function update(): void {
    const categories = categoriesOf(app.state().changes, ui.lang, t.categories.unnamed);
    const signature = JSON.stringify(categories);
    if (signature === shown) return;
    shown = signature;
    // The rows are made again and the list stays where it was scrolled to. The focus goes to the
    // same control of the same category; of a removed one, to the row that took its place; after
    // a category was added, back to the row that adds one. A focused widget that is removed
    // without a successor leaves the window without focus, and the next key scrolls to the top.
    let focused: Focused | undefined = addRow?.has_focus ? 'add' : undefined;
    [...controls].forEach(([id, own], row) => {
      const at = own.findIndex((control) => control.has_focus);
      if (at >= 0) focused = { id, row, at };
    });
    keepScroll(body, () => rebuild(categories, focused));
  }

  function rebuild(categories: Category[], focused: Focused | undefined): void {
    controls.clear();
    for (let child = body.get_first_child(); child !== null; child = body.get_first_child()) {
      body.remove(child);
    }
    // First, because the list below is longer than a phone's screen (issue 163).
    const words = new Adw.ActionRow({
      title: n.words.title,
      subtitle: n.words.subtitle,
      activatable: true,
    });
    words.add_suffix(new Gtk.Image({ icon_name: 'go-next-symbolic' }));
    words.connect('activated', () => ui.push(wordsPage(ui)));
    const recognised = new Adw.PreferencesGroup();
    recognised.add(words);
    body.append(recognised);
    const group = new Adw.PreferencesGroup({ description: t.categories.intro });
    for (const category of categories) group.add(row(category));
    body.append(group);

    // No `Adw.ButtonRow`: it came with libadwaita 1.6, and on 1.5, which the app supports, the
    // whole page did not open (issue 202).
    const fresh = new Adw.ActionRow({ title: n.categories.add, activatable: true });
    fresh.add_prefix(new Gtk.Image({ icon_name: 'list-add-symbolic' }));
    fresh.connect('activated', () => {
      const field = new Adw.EntryRow({ title: t.categories.addLabel, show_apply_button: true });
      editInPlace(
        fresh,
        field,
        (text) => void app.act((deps, spaceId) => addCategory(deps, spaceId, text)).then(failed),
        fresh,
      );
    });
    const adding = new Adw.PreferencesGroup();
    adding.add(fresh);
    body.append(adding);
    addRow = fresh;
    if (focused === undefined) return;
    if (focused === 'add') {
      fresh.grab_focus();
      return;
    }
    const own = controls.get(focused.id) ?? [...controls.values()][focused.row];
    if (own === undefined) fresh.grab_focus();
    else own[Math.min(focused.at, own.length - 1)].grab_focus();
  }

  update();
  return { page, update };
}

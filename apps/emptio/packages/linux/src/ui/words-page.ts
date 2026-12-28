// The words that give a new entry its category (issue 163): the household's own with a remove
// button, a row that adds one, and the built-in ones of each category to be read. No text field
// is on this page, so a drag that starts anywhere scrolls it (issue 162); adding opens a page.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { TOAST_ROOM } from '@nexumia-de/gjs';
import {
  builtInWords,
  categoriesOf,
  ownWords,
  removeWord,
  setWord,
  type OwnWord,
} from '@emptio/app/core';
import type { Page, Ui } from './context';
import { keepScroll } from './edit-in-place';
import { newWordPage } from './new-word-page';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function wordsPage(ui: Ui): Page {
  const { app, t, n } = ui;
  const view = new Adw.ToolbarView();
  view.add_top_bar(new Adw.HeaderBar());
  const page = new Adw.NavigationPage({ title: n.words.title, child: view });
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
  const add = new Gtk.Button({
    label: n.words.add,
    hexpand: true,
    css_classes: ['suggested-action', 'emptio-target'],
  });
  add.connect('clicked', () => ui.push(newWordPage(ui)));
  const bar = new Gtk.Box({ css_classes: ['toolbar'] });
  bar.append(add);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));

  /** The remove buttons by word, in the order shown. */
  const removers = new Map<string, any>();
  /** The categories whose built-in words are open. */
  const open = new Set<string>();

  function ownRow({ word, category }: OwnWord): any {
    // Markup is switched off before the texts are set: a name may hold "&" or "<".
    const row = new Adw.ActionRow({ use_markup: false });
    row.set_title(word);
    row.set_subtitle(category.name);
    const remove = new Gtk.Button({
      icon_name: 'user-trash-symbolic',
      valign: Gtk.Align.CENTER,
      tooltip_text: t.words.remove,
      css_classes: ['flat', 'emptio-target'],
    });
    remove.update_property([Gtk.AccessibleProperty.LABEL], [t.words.removeOf(word)]);
    remove.connect('clicked', () => {
      void app
        .act((deps, spaceId) => removeWord(deps, spaceId, word).then(() => true))
        .then((done) => {
          if (done === undefined) return ui.toast(t.failure.write);
          ui.toast(n.words.removed(word), {
            label: t.list.undo,
            run: () =>
              void app.act((deps, spaceId) =>
                setWord(deps, spaceId, category.id, word, { ifFree: true }),
              ),
          });
        });
    });
    row.add_suffix(remove);
    removers.set(word, remove);
    return row;
  }

  function builtInRow(id: string, name: string, words: readonly string[]): any {
    const row = new Adw.ExpanderRow({ use_markup: false, expanded: open.has(id) });
    row.set_title(name);
    row.connect('notify::expanded', () => {
      if (row.get_expanded()) open.add(id);
      else open.delete(id);
    });
    const text = new Gtk.Label({
      label: words.join(', '),
      wrap: true,
      xalign: 0,
      margin_top: 12,
      margin_bottom: 12,
      margin_start: 12,
      margin_end: 12,
      css_classes: ['dimmed'],
    });
    row.add_row(new Gtk.ListBoxRow({ child: text, activatable: false, selectable: false }));
    return row;
  }

  let shown = '';
  function update(): void {
    const state = app.state();
    const signature = JSON.stringify([state.changes, state.words]);
    if (signature === shown) return;
    shown = signature;
    keepScroll(body, rebuild);
  }

  function rebuild(): void {
    const at = [...removers.values()].findIndex((button) => button.has_focus);
    removers.clear();
    for (let child = body.get_first_child(); child !== null; child = body.get_first_child()) {
      body.remove(child);
    }
    const { changes, words } = app.state();
    const categories = categoriesOf(changes, ui.lang, t.categories.unnamed);
    const mine = ownWords(words, categories);
    const own = new Adw.PreferencesGroup({ title: n.words.own, description: t.words.intro });
    if (mine.length === 0) own.add(new Adw.ActionRow({ title: n.words.none }));
    for (const word of mine) own.add(ownRow(word));
    body.append(own);
    const builtIn = new Adw.PreferencesGroup({
      title: n.words.builtIn,
      description: n.words.builtInIntro,
    });
    for (const { category, words: names } of builtInWords(words, categories, ui.lang)) {
      builtIn.add(builtInRow(category.id, category.name, names));
    }
    body.append(builtIn);
    // A focused button that is removed hands the focus to the row that took its place; without
    // one the window has no focus, and the next key would scroll the page to its top.
    if (at < 0) return;
    const left = [...removers.values()];
    (left[Math.min(at, left.length - 1)] ?? add).grab_focus();
  }

  update();
  return { page, update };
}

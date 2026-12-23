// A new word of the household: the word, the category it stands for, and where a new entry of
// that name goes now (issue 163). A word that has a category already moves to the one chosen.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { categoriesOf, categoryNow, setWord } from '@emptio/app/core';
import { TOAST_ROOM, editOnTap } from '@nexumia-de/gjs';
import { wordKey } from '@nexumia-de/list';
import type { Page, Ui } from './context';

export function newWordPage(ui: Ui): Page {
  const { app, t, n } = ui;
  const view = new Adw.ToolbarView();
  view.add_top_bar(new Adw.HeaderBar());
  const page = new Adw.NavigationPage({ title: n.words.newWord, child: view });

  const all = categoriesOf(app.state().changes, ui.lang, t.categories.unnamed);
  const choices = all.filter((c) => !c.hidden);
  const word = editOnTap(new Adw.EntryRow({ title: n.words.word }));
  const category = new Adw.ComboRow({
    title: t.words.category,
    model: Gtk.StringList.new(choices.map((c) => c.name)),
  });
  const fields = new Adw.PreferencesGroup();
  fields.add(word);
  fields.add(category);
  const now = new Gtk.Label({
    wrap: true,
    xalign: 0,
    margin_top: 12,
    margin_start: 12,
    css_classes: ['dimmed', 'caption'],
  });

  /** The person chose a category; until then the choice follows what the word is recognised as. */
  let chosen = false;
  let following = false;
  category.connect('notify::selected', () => {
    if (!following) chosen = true;
  });
  word.connect('changed', () => {
    const found = categoryNow(word.get_text(), app.state(), all);
    now.set_label(found === undefined ? '' : t.words.now(found.name));
    const at = choices.findIndex((c) => c.id === found?.id);
    if (chosen || at < 0) return;
    following = true;
    category.set_selected(at);
    following = false;
  });

  const save = new Gtk.Button({
    label: t.words.add,
    hexpand: true,
    css_classes: ['suggested-action', 'emptio-target'],
  });
  save.connect('clicked', () => {
    const text: string = word.get_text();
    if (wordKey(text) === '') {
      word.add_css_class('error');
      return ui.toast(n.words.needed);
    }
    const target = choices[category.get_selected()];
    if (target === undefined) return;
    // One write per word: a second tap while it is written does nothing.
    save.set_sensitive(false);
    void app
      .act((deps, spaceId) => setWord(deps, spaceId, target.id, text))
      .then((stored) => {
        save.set_sensitive(true);
        if (stored === undefined) return ui.toast(t.failure.write);
        if (stored === null) return ui.toast(t.words.gone);
        ui.toast(n.words.added(stored, target.name));
        // Gone back meanwhile (a swipe), the page shown now stays.
        if (ui.nav.get_visible_page() === page) ui.nav.pop();
      });
  });
  const bar = new Gtk.Box({ css_classes: ['toolbar'] });
  bar.append(save);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));

  const body = new Gtk.Box({
    orientation: Gtk.Orientation.VERTICAL,
    margin_top: 12,
    margin_bottom: 24,
    margin_start: 12,
    margin_end: 12,
    css_classes: [TOAST_ROOM],
  });
  body.append(fields);
  body.append(now);
  view.set_content(
    new Gtk.ScrolledWindow({
      hscrollbar_policy: Gtk.PolicyType.NEVER,
      child: new Adw.Clamp({ maximum_size: 600, child: body }),
    }),
  );
  // What is typed is not replaced by a change from elsewhere.
  return { page, update: () => undefined };
}

// "Your staples", pushed from Stock: every staple of the shown space by name, with "It's gone" (on the
// shopping list and out, still a staple) or, for one that is out, "It's there again"; each writes at
// once and offers Undo. "Change staples" in the bottom bar opens the page that sets them up. The web
// app has this list on its Stock screen (screens/stock/staples.ts); the words are its own.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import type { StapleNow, TakeBack } from '../staples';
import { barButton, clear, column, statusPage, text, titled, type Page, type Ui } from './context';
import { staplesSetupPage } from './staples-setup-page';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function staplesPage(ui: Ui): Page {
  const { session, t } = ui;
  const s = ui.s.stock;
  const head = titled(s.staplesHeading);
  const { scrolled, body } = column();
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(head.header);
  const bar = new Gtk.Box({ spacing: 6, css_classes: ['toolbar'] });
  const change = barButton(s.staplesEdit, false, () => ui.push(staplesSetupPage(ui)));
  bar.append(change);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));
  const page = new Adw.NavigationPage({ title: s.staplesHeading, tag: 'staples', child: view });

  /** What was done, with Undo; `undone` is said once it is taken back. */
  const said = (label: string, takeBack: TakeBack, undone: string): void =>
    ui.toast(label, {
      label: s.undo,
      run: () => void takeBack().then((ok) => ui.toast(ok ? undone : t.failure.write)),
    });

  const isGone = async (id: string, name: string): Promise<void> => {
    const done = await session.staples.gone(id);
    if (done === undefined) return ui.toast(t.failure.write);
    said(
      done.onList ? s.staplesOnList(name) : s.staplesGoneLabel(name),
      done.takeBack,
      s.restored(name),
    );
  };
  const isBack = async (id: string, name: string): Promise<void> => {
    const takeBack = await session.staples.thereAgain(id);
    if (takeBack === undefined) return ui.toast(t.failure.write);
    said(s.staplesBackAgain(name), takeBack, s.staplesGoneAgain(name));
  };

  function row({ id, state }: StapleNow, name: string): any {
    const there = state === 'there';
    const line = new Adw.ActionRow({ use_markup: false, title_lines: 0 });
    line.set_title(name);
    if (!there)
      line.set_subtitle(state === 'gone-on-list' ? s.staplesGoneOnList : s.staplesGoneOnly);
    const button = new Gtk.Button({
      label: there ? s.staplesGoneButton : s.staplesThereAgain,
      valign: Gtk.Align.CENTER,
      css_classes: ['flat', 'culina-target'],
    });
    button.update_property(
      [Gtk.AccessibleProperty.LABEL],
      [there ? s.staplesGoneLabel(name) : s.staplesThereAgainLabel(name)],
    );
    button.connect('clicked', () => {
      // Until the write is read back and the row drawn anew: a second tap is no second action.
      button.set_sensitive(false);
      void (there ? isGone(id, name) : isBack(id, name)).then(() => button.set_sensitive(true));
    });
    line.add_suffix(button);
    return line;
  }

  let shown = '';
  function update(): void {
    const { space, phase } = session.state();
    const staples = session.staples.now();
    const signature = JSON.stringify([staples, space?.id, space?.deviceOnly, phase]);
    if (signature === shown) return;
    shown = signature;
    clear(body);
    change.set_label(staples.length === 0 ? s.staplesOfferGo : s.staplesEdit);
    change.set_sensitive(phase === 'ready');
    if (staples.length === 0) {
      body.append(statusPage({ title: s.staplesNone, icon_name: 'view-list-symbolic' }));
      return;
    }
    body.append(
      text(space?.deviceOnly === true ? t.staples.goneOnDevice : t.staples.gone, 'dimmed'),
    );
    // By name, there or out: a row stays under the finger that said it is gone.
    const named = staples.map((staple) => ({ staple, name: ui.nameOf(staple.id) }));
    named.sort((a, b) => a.name.localeCompare(b.name, ui.lang));
    const group = new Adw.PreferencesGroup();
    for (const { staple, name } of named) group.add(row(staple, name));
    body.append(group);
  }
  update();
  return { page, update };
}

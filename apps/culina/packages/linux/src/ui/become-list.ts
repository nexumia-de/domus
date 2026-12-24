// "What it can become" on "What I have" and "Cooking now" (the web app's
// src/screens/cook/cooking-become.ts): up to five dishes, each with what of the ticked foods it uses and
// what it lacks, or one quiet line. A box of its own in the page: the dishes come later than the
// rest, a spinner beside the heading until then, and are put in here alone, so nothing else is drawn
// anew under a finger. A tap opens the
// dish, a frame with the filling it was offered with. Which dishes is `ui.canBecome`.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { lacksLine, type PanDish } from '@culina/app/core';
import { withoutPeriod } from '@nexumia-de/gjs/periods';
import { text, type Ui } from './context';
import { dishPage } from './dish-page';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface BecomeList {
  /** Put into the page; hidden while there is nothing to say. */
  box: any;
  /** Works the dishes out for these foods, if they are not there yet. */
  refresh(pan: readonly string[]): void;
  /** The page is no longer shown: stops the work going on. */
  drop(): void;
}

export function becomeList(ui: Ui): BecomeList {
  const t = ui.s.cook;
  const spinner = new Gtk.Spinner({ visible: false, valign: Gtk.Align.CENTER });
  const group = new Adw.PreferencesGroup({ title: t.becomeHeading, header_suffix: spinner });
  const none = text('', 'dimmed');
  const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, visible: false });
  box.append(group);
  box.append(none);
  const work = ui.canBecome.work(() => draw());
  let drawn: ReturnType<typeof work.now>;
  let rows = new Map<string, any>();

  /** With one food ticked every dish uses it, so no row says so. */
  const rowOf = (dish: PanDish, one: boolean): any => {
    const row = new Adw.ActionRow({
      use_markup: false,
      activatable: true,
      subtitle_lines: 0,
      css_classes: ['culina-target'],
    });
    row.set_title(dish.entry.name);
    const lines = [
      one ? undefined : t.becomeUses(dish.uses.map(ui.nameOf).join(', ')),
      lacksLine(dish),
    ];
    row.set_subtitle(lines.filter((line) => line !== undefined).join('\n'));
    row.add_suffix(new Gtk.Image({ icon_name: 'go-next-symbolic' }));
    row.connect('activated', () => {
      if (dish.filling !== undefined) ui.session.applyFilling(dish.entry.id, dish.filling);
      ui.push(dishPage(ui, dish.entry.id));
    });
    return row;
  };

  const putRows = (dishes: readonly PanDish[], one: boolean): void => {
    const focused = [...rows].find(([, row]) => row.is_focus())?.[0];
    for (const row of rows.values()) group.remove(row);
    rows = new Map(dishes.map((dish) => [dish.entry.id, rowOf(dish, one)]));
    for (const row of rows.values()) group.add(row);
    // The keyboard stays on the dish it was on.
    if (focused !== undefined) rows.get(focused)?.grab_focus();
  };

  const draw = (): void => {
    const busy = work.busy();
    const now = work.now();
    spinner.set_visible(busy);
    spinner.set_spinning(busy);
    box.update_state([Gtk.AccessibleState.BUSY], [busy]);
    if (now !== drawn) putRows(now?.dishes ?? [], now?.ticked === 1);
    drawn = now;
    const nothing = now !== undefined && now.dishes.length === 0;
    if (nothing) none.set_label(withoutPeriod(t.becomeNone(now.ticked)));
    none.set_visible(nothing);
    // Before the first answer the heading stands alone, with the spinner.
    group.set_visible(rows.size > 0 || (busy && !nothing));
    box.set_visible(nothing || group.get_visible());
  };

  return { box, refresh: work.refresh, drop: work.drop };
}

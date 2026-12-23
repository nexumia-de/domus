// "Choose what goes in" on the dish page of a frame: the named combinations, one row each with a
// radio button, and under them a combo row per slot with alternatives, titled with its role. Either
// changes the web app's choice through the session; `sync` then makes the other follow, so the
// button of the combination the dish shows is on, also when it was chosen slot by slot, and none is
// when the dish shows no named one. The widgets are made once and stay in the page
// over its redraws: a redraw that takes the combo row out while its list closes makes GTK log a
// critical for the surface that is gone, and loses the focus.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { roleLabel } from '@culina/app/core';
import type { Ui } from './context';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface FrameChoice {
  widget: any;
  /** Shows the choice as it is now; called on every draw of the page. */
  sync(): void;
}

/** @returns undefined for a dish without a choice. */
export function frameChoice(ui: Ui, id: string, redraw: () => void): FrameChoice | undefined {
  const { session, s } = ui;
  const choices = session.fillings(id);
  if (choices.length === 0) return undefined;
  const widget = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 12 });
  const combinations = session.combinations(id);
  let syncing = false;

  const buttons = combinations.map(({ name }, index) => {
    const button = new Gtk.CheckButton({ valign: Gtk.Align.CENTER });
    button.connect('toggled', () => {
      if (syncing || !button.get_active()) return;
      if (session.chooseCombination(id, index)) redraw();
    });
    return { button, name };
  });
  const [first] = buttons;
  if (first !== undefined) {
    const group = new Adw.PreferencesGroup({
      title: s.classics.fillingHeading,
      description: s.classics.framework.combinationsLabel,
    });
    for (const { button, name } of buttons) {
      if (button !== first.button) button.set_group(first.button);
      const row = new Adw.ActionRow({ use_markup: false, activatable_widget: button });
      row.set_title(name);
      row.add_prefix(button);
      group.add(row);
    }
    widget.append(group);
  }

  const slots = new Adw.PreferencesGroup(
    first === undefined ? { title: s.classics.fillingHeading } : {},
  );
  const rows = choices.map((choice) => {
    const row = new Adw.ComboRow({
      title: roleLabel(choice.role),
      use_markup: false,
      model: Gtk.StringList.new(choice.options.map((option) => option.name)),
      // `fillingChoices` puts the recipe in the dish first. The model is made once, so the
      // options keep their places after a choice.
      selected: 0,
    });
    row.connect('notify::selected', () => {
      const option = choice.options[row.get_selected()];
      if (syncing || option === undefined) return;
      if (session.chooseFilling(id, choice.slotIndex, option.id)) redraw();
    });
    slots.add(row);
    return { row, choice };
  });
  widget.append(slots);

  return {
    widget,
    sync() {
      syncing = true;
      session.combinations(id).forEach(({ shown }, k) => buttons[k]?.button.set_active(shown));
      const now = new Map(session.fillings(id).map((c) => [c.slotIndex, c.current]));
      for (const { row, choice } of rows) {
        const at = choice.options.findIndex((o) => o.id === now.get(choice.slotIndex));
        if (at >= 0 && at !== row.get_selected()) row.set_selected(at);
      }
      syncing = false;
    },
  };
}

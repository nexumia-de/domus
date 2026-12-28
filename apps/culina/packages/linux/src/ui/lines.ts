// The ingredient lines of a dish or a step as one boxed list. A line with an amount shows it in
// bold in a column of its own, as wide as the longest amount of the list (a size group; the dish
// page gives all its lists one, so the column is as wide in every group, issue 103). A line
// without an amount keeps an empty amount cell, so all names stand in one column; the web app
// shows such a line as its name alone from the left edge (docs/native-linux.md#the-ingredient-list).
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import type { LineView } from '@culina/app/core';
import { amountLines } from '../amount-lines';
import { withoutPeriod } from '@nexumia-de/gjs/periods';
import type { Ui } from './context';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function lineList(
  ui: Ui,
  lines: readonly LineView[],
  amounts: any = new Gtk.SizeGroup({ mode: Gtk.SizeGroupMode.HORIZONTAL }),
): any {
  const list = new Gtk.ListBox({
    selection_mode: Gtk.SelectionMode.NONE,
    css_classes: ['boxed-list'],
  });
  for (const line of lines) {
    // Markup is switched off: a name or a note may hold "&" or "<".
    const row = new Adw.ActionRow({ use_markup: false, css_classes: ['culina-target'] });
    row.set_title(line.name);
    const notes = [
      line.note,
      line.optional ? ui.s.classics.optional : undefined,
      line.settled ? ui.s.classics.settledMark : undefined,
    ].filter((note): note is string => note !== undefined);
    if (notes.length > 0) row.set_subtitle(notes.map(withoutPeriod).join(' · '));
    // A line without an amount keeps an empty cell, so every name stands in one column.
    const label = new Gtk.Label({
      // A label that wraps by itself may get less than its natural width, row by row, and its name
      // then stood out of the column (issue 174). With its own line breaks it is never narrower.
      label: amountLines(line.amount ?? line.amountWord ?? '').join('\n'),
      width_chars: 8,
      xalign: 0,
      valign: Gtk.Align.CENTER,
      use_markup: false,
      css_classes: ['heading'],
    });
    amounts.add_widget(label);
    row.add_prefix(label);
    list.append(row);
  }
  return list;
}

// Rows of the preferences that show a choice of a fixed list and keep it at once: any choice
// (`choiceRow`), and the style every native app offers (`styleRow`).
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { STYLES, choiceOf } from './choice';
import type { FilePrefs } from './prefs';
import { applyStyle } from './style';
import type { SharedTexts } from './texts';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ChoiceRowOptions<T extends string> {
  title: string;
  /** The choices in the order they are listed; the first is the default. */
  choices: readonly T[];
  labels: Readonly<Record<T, string>>;
  prefs: FilePrefs;
  /** The key the choice is kept under. */
  key: string;
  /** Called after the choice was kept. */
  chosen?: (choice: T) => void;
}

export function choiceRow<T extends string>(o: ChoiceRowOptions<T>): any {
  const row = new Adw.ComboRow({
    title: o.title,
    model: Gtk.StringList.new(o.choices.map((item) => o.labels[item])),
    selected: o.choices.indexOf(choiceOf(o.choices, o.prefs.get(o.key))),
  });
  row.connect('notify::selected', () => {
    const choice = o.choices[row.get_selected()] ?? (o.choices[0] as T);
    o.prefs.set(o.key, choice);
    o.chosen?.(choice);
  });
  return row;
}

/** Follow System, Light or Dark; a choice is drawn at once. */
export function styleRow(o: {
  texts: Pick<SharedTexts, 'preferences'>;
  prefs: FilePrefs;
  key: string;
}): any {
  const p = o.texts.preferences;
  return choiceRow({
    title: p.style,
    choices: STYLES,
    labels: p.styles,
    prefs: o.prefs,
    key: o.key,
    chosen: applyStyle,
  });
}

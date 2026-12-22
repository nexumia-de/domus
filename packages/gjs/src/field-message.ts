// What is wrong with a text field, said at the field: a line right above it that shows the whole
// text, the field marked and focused. A toast has one line, so at 360 px a longer text was cut
// off, and it covered the field at the bottom of the page (issue 217). The line stays until
// something is typed into the field.
import Adw from 'gi://Adw?version=1';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface FieldMessage {
  /** The line for the text, hidden while there is none: add it to the group right before the field. */
  line: any;
  /** False, with nothing said, when the field is not on the screen: say it another way then. */
  say(text: string): boolean;
  clear(): void;
}

/** @param field An `AdwEntryRow` or `AdwPasswordEntryRow`. */
export function fieldMessage(field: any): FieldMessage {
  const label = new Gtk.Label({
    css_classes: ['error'],
    wrap: true,
    xalign: 0,
    margin_top: 12,
    margin_bottom: 12,
    margin_start: 12,
    margin_end: 12,
  });
  const line = new Adw.PreferencesRow({
    child: label,
    visible: false,
    activatable: false,
    can_focus: false,
  });
  const invalid = (now: boolean): void => {
    const state = now ? Gtk.AccessibleInvalidState.TRUE : Gtk.AccessibleInvalidState.FALSE;
    field.get_delegate().update_state([Gtk.AccessibleState.INVALID], [state]);
  };
  const clear = (): void => {
    if (!line.get_visible()) return;
    line.set_visible(false);
    field.remove_css_class('error');
    invalid(false);
  };
  field.connect('changed', clear);
  return {
    line,
    clear,
    say(text) {
      if (!field.get_mapped()) return false;
      label.set_label(text);
      line.set_visible(true);
      field.add_css_class('error');
      invalid(true);
      field.grab_focus();
      // The line has its place only after the next layout; then both are scrolled into view.
      let frames = 0;
      line.add_tick_callback(() => {
        if (++frames < 3) return GLib.SOURCE_CONTINUE;
        const viewport = line.get_ancestor(Gtk.Viewport);
        // One call only: a second one takes the place of the first. The field stands below the
        // line, so when it is not cut off at the bottom, only the line can be out of view.
        const [, box] = viewport ? field.compute_bounds(viewport) : [false, null];
        const below = box !== null && box.origin.y + box.size.height > viewport.get_height();
        viewport?.scroll_to(below ? field : line, null);
        return GLib.SOURCE_REMOVE;
      });
      return true;
    },
  };
}

// A row of a list that becomes a text field only when asked to (issue 162). A list whose rows
// are text fields cannot be scrolled on a phone: a drag that starts on a field can focus it, the
// on-screen keyboard comes up and the list scrolls back to the field
// (packages/gjs/docs/platform.md#text-fields-in-a-scrolling-list). So the categories show plain
// rows, and only a tap on a row's pencil (or on the add row) puts a field in its place.
import GLib from 'gi://GLib';
import Gdk from 'gi://Gdk?version=4.0';
import Gtk from 'gi://Gtk?version=4.0';

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Runs `move`, which moves the focus, without the scrolled window around `widget` following it.
 * A widget that takes the focus before it has its place is seen at the top of the list; and a
 * focused widget that is removed hands the focus to its list, which gives it to its first row.
 * Either way the list would scroll to its top, away from the row the person was at.
 */
export function keepScroll(widget: any, move: () => void): void {
  const viewport = widget.get_ancestor(Gtk.Viewport.$gtype);
  viewport?.set_scroll_to_focus(false);
  try {
    move();
  } finally {
    viewport?.set_scroll_to_focus(true);
  }
}

/**
 * Shows `field` (an `AdwEntryRow`) in place of `shown`, a row of a list box, and focuses it with
 * the cursor at the end. Applying it (Enter or its apply button) runs `apply` with the text;
 * Escape or the focus leaving the field closes it without applying. Closed, `shown` is back;
 * after Enter or Escape `back` (the button that opened it) takes the focus again.
 */
export function editInPlace(
  shown: any,
  field: any,
  apply: (text: string) => void,
  back: any,
): void {
  const list = shown.get_parent();
  keepScroll(list, () => {
    list.insert(field, shown.get_index());
    shown.set_visible(false);
  });
  let open = true;
  const close = (refocus: boolean): void => {
    if (!open) return;
    open = false;
    keepScroll(list, () => {
      shown.set_visible(true);
      if (refocus) back.grab_focus();
      list.remove(field);
    });
  };
  field.connect('apply', () => {
    const text: string = field.get_text();
    close(true);
    apply(text);
  });
  const keys = new Gtk.EventControllerKey({ propagation_phase: Gtk.PropagationPhase.CAPTURE });
  keys.connect('key-pressed', (_controller: unknown, keyval: number) => {
    if (keyval !== Gdk.KEY_Escape) return false;
    close(true);
    return true;
  });
  field.add_controller(keys);
  // The apply button does not take the focus on a click, so a tap on it is no leaving. The
  // field is removed after the focus change is through, not during it. A window that another
  // window or app covers reports a leave too but keeps the field as its focus: then the field
  // stays open with what was typed, for when the person comes back.
  const focus = new Gtk.EventControllerFocus();
  focus.connect('leave', () => {
    GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
      const now = field.get_root()?.get_focus();
      if (!now || !(now === field || now.is_ancestor(field))) close(false);
      return GLib.SOURCE_REMOVE;
    });
  });
  field.add_controller(focus);
  keepScroll(list, () => {
    field.grab_focus_without_selecting();
    field.set_position(-1);
  });
}

// The toasts of a native app's window, over its navigation view, with the web frame's timing
// (`TOAST_MS` of the host package). As in the web frame a new toast takes the place of the one
// before: libadwaita would let it wait, and the Undo on the screen would belong to an older action
// than the last one (issue 227).
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import Pango from 'gi://Pango';
import { TOAST_MS } from '@nexumia-de/hospes';
import { placeToasts } from './toast-place';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ToastUndo {
  label: string;
  run: () => void;
}

export interface Toasts {
  /**
   * The `Adw.ToastOverlay` around the content: the window's content. It has the style class
   * `has-toast` while a toast shows, which gives a column with the class `TOAST_ROOM` its room.
   */
  overlay: any;
  /**
   * A toast at the bottom in place of the one before; `undo` adds its button. The text is shown
   * as it is, no markup.
   */
  toast(text: string, undo?: ToastUndo): void;
  /** Says what is no action of the person ("Syncing …"); not said while an Undo shows. */
  notice(text: string): void;
  /** Takes the toast away: for an action that says nothing itself. */
  clear(): void;
}

/**
 * A toast's text on as many lines as it needs. A word longer than a line is broken: whole, it would
 * push the button off a phone's screen.
 */
const wrapping = (text: string): any =>
  new Gtk.Label({
    label: text,
    wrap: true,
    wrap_mode: Pango.WrapMode.WORD_CHAR,
    xalign: 0,
    css_classes: ['heading'],
  });

/** What stands beside a toast's text: its margins, its padding and the close button. */
const BESIDE = 24 + 18 + 48;
/** Around the words of a toast's button: its padding and the gap before it. */
const AROUND_BUTTON = 34 + 12;

/** No line of a toast is wider on a desktop. */
const WIDEST = 420;

/** Between a toast's text and the button under it. */
const ABOVE_BUTTON = 6;

/** A text on as many lines as it needs: a toast's custom title. */
interface WholeText {
  widget: any;
  height: number;
  /** The button when it stands under the text, in `widget`; the toast then gets none of its own. */
  button: any;
}

/**
 * What shows a text that is too long for the one line of a toast's own title, which would end in
 * "…" on a phone; null for a text that fits. It wraps to the width that is left in `around`, what
 * the toast lies over. The button stands beside the text, or under it where that makes the toast
 * lower: at 200 % a phone leaves about 50 px beside "Rückgängig", and the text ran over the
 * window's edge on 20 lines (issue 325).
 */
function wholeText(around: any, text: string, button?: string): WholeText | null {
  const label = wrapping(text);
  const layoutOf = (words: string): any => {
    const layout = label.create_pango_layout(words);
    layout.set_font_description(bold(label));
    return layout;
  };
  const widthOf = (words: string): number => layoutOf(words).get_pixel_size()[0];
  const heightAt = (width: number): number => {
    const layout = layoutOf(text);
    layout.set_width(width * Pango.SCALE);
    layout.set_wrap(Pango.WrapMode.WORD_CHAR);
    return layout.get_pixel_size()[1];
  };
  const full = around.get_width() - BESIDE;
  const beside = Math.min(
    full - (button === undefined ? 0 : widthOf(button) + AROUND_BUTTON),
    WIDEST,
  );
  if (widthOf(text) <= beside) return null;
  label.set_max_width_chars(1);
  // The height too: in a row lower than its lines a label asks for the width at which its text fits
  // that height, and takes it from the button ("Rüc…", issue 316).
  const size = (width: number, height: number): void => label.set_size_request(width, height);
  label.set_halign(Gtk.Align.START);
  // Without any room beside the button there is no height to compare: Pango takes a width below 0
  // for no limit.
  const height = beside > 0 ? heightAt(beside) : Infinity;
  if (button !== undefined) {
    const under = new Gtk.Button({ label: button, halign: Gtk.Align.END });
    const width = Math.min(full, WIDEST);
    const lines = heightAt(width);
    const stacked = lines + ABOVE_BUTTON + under.measure(Gtk.Orientation.VERTICAL, -1)[1];
    if (stacked < height) {
      size(width, lines);
      const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: ABOVE_BUTTON });
      box.append(label);
      box.append(under);
      return { widget: box, height: stacked, button: under };
    }
  }
  size(beside, height);
  return { widget: label, height, button: null };
}

/** The font of a toast's text, which the label has only once it is on the screen. */
function bold(label: any): any {
  const font = label.get_pango_context().get_font_description().copy();
  font.set_weight(Pango.Weight.BOLD);
  return font;
}

/** The toasts over `nav`, the window's `Adw.NavigationView`: above the shown page's bottom bar. */
export function createToasts(nav: any): Toasts {
  const overlay = new Adw.ToastOverlay({ child: nav });
  const makeRoom = placeToasts(overlay, nav);
  /** The toast on the screen and whether it offers Undo. */
  let shown: { toast: any; undo: boolean } | null = null;
  const clear = (): void => shown?.toast.dismiss();
  const gone = (toast: any): void => {
    if (shown?.toast !== toast) return;
    shown = null;
    overlay.remove_css_class('has-toast');
  };
  const say = (text: string, undo?: ToastUndo): void => {
    clear();
    const ms = undo ? TOAST_MS.action : TOAST_MS.plain;
    const toast = new Adw.Toast({ title: text, use_markup: false, timeout: ms / 1000 });
    const whole = wholeText(overlay, text, undo?.label);
    if (whole !== null) toast.set_custom_title(whole.widget);
    makeRoom(whole?.height ?? 0);
    if (undo && whole?.button) {
      whole.button.connect('clicked', () => {
        // The button stays on the screen while the toast fades: a second tap undoes nothing more.
        if (shown?.toast !== toast) return;
        toast.dismiss();
        undo.run();
      });
    } else if (undo) {
      toast.set_button_label(undo.label);
      toast.connect('button-clicked', () => {
        // libadwaita dismisses it after this handler; `run` must not do it a second time.
        gone(toast);
        undo.run();
      });
    }
    toast.connect('dismissed', () => gone(toast));
    shown = { toast, undo: undo !== undefined };
    overlay.add_css_class('has-toast');
    overlay.add_toast(toast);
  };
  return {
    overlay,
    toast: say,
    notice(text) {
      if (shown?.undo !== true) say(text);
    },
    clear,
  };
}

export interface DialogToasts {
  say(text: string): void;
  /** Takes the toast away: it would cover what is said at a field. */
  dismiss(): void;
}

/**
 * What a preferences dialog says in a toast of its own, for what belongs to no field (those are
 * said by field-message.ts). The whole text is shown, on as many lines as it needs: a toast's
 * own title has one line and ends in "…" on a phone. It stays as long as one with Undo, and a
 * new one takes the place of the one before, which is no longer true.
 */
export function dialogToasts(dialog: any): DialogToasts {
  let shown: any = null;
  const dismiss = (): void => shown?.dismiss();
  const say = (text: string): void => {
    dismiss();
    const toast = new Adw.Toast({
      title: text,
      use_markup: false,
      timeout: TOAST_MS.action / 1000,
    });
    // As wide as the dialog's content has room for: a limit in characters grows with the text size
    // and pushed the text and the close button over the edge at 150 % (issue 322).
    const whole = wholeText(dialog.get_child(), text);
    if (whole !== null) toast.set_custom_title(whole.widget);
    toast.connect('dismissed', () => {
      if (shown === toast) shown = null;
    });
    shown = toast;
    dialog.add_toast(toast);
  };
  return { say, dismiss };
}

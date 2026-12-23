// The toasts of a native app's window, over its navigation view, with the web frame's timing
// (`TOAST_MS` of the host package). As in the web frame a new toast takes the place of the one
// before: libadwaita would let it wait, and the Undo on the screen would belong to an older action
// than the last one (issue 227).
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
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

/** The toasts over `nav`, the window's `Adw.NavigationView`: above the shown page's bottom bar. */
export function createToasts(nav: any): Toasts {
  const overlay = new Adw.ToastOverlay({ child: nav });
  placeToasts(overlay, nav);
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
    if (undo) {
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
    const label = new Gtk.Label({
      label: text,
      wrap: true,
      xalign: 0,
      // Without a limit the label asks for the width of its whole text on one line, and
      // libadwaita 1.5 clips it there. 28 fit beside the close button at 360 px.
      max_width_chars: 28,
      css_classes: ['heading'],
    });
    const toast = new Adw.Toast({ custom_title: label, timeout: TOAST_MS.action / 1000 });
    toast.connect('dismissed', () => {
      if (shown === toast) shown = null;
    });
    shown = toast;
    dialog.add_toast(toast);
  };
  return { say, dismiss };
}

// The toasts of a native app's window, over its navigation view, with the web frame's timing
// (`TOAST_MS` of the host package). Unlike the web frame, a new toast waits until the one
// before it has gone: that is libadwaita's own rule, and no Undo is cut short by it.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { TOAST_MS } from '@nexumia-de/hospes';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ToastUndo {
  label: string;
  run: () => void;
}

export interface Toasts {
  /** The `Adw.ToastOverlay` around the content: the window's content. */
  overlay: any;
  /** A toast at the bottom; `undo` adds its button. The text is shown as it is, no markup. */
  toast(text: string, undo?: ToastUndo): void;
}

export function createToasts(child: any): Toasts {
  const overlay = new Adw.ToastOverlay({ child });
  return {
    overlay,
    toast(text, undo) {
      const ms = undo ? TOAST_MS.action : TOAST_MS.plain;
      const toast = new Adw.Toast({ title: text, use_markup: false, timeout: ms / 1000 });
      if (undo) {
        toast.set_button_label(undo.label);
        toast.connect('button-clicked', undo.run);
      }
      overlay.add_toast(toast);
    },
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

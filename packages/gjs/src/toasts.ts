// The toasts of a native app's window, over its navigation view, with the web frame's timing
// (`TOAST_MS` of the host package). Unlike the web frame, a new toast waits until the one
// before it has gone: that is libadwaita's own rule, and no Undo is cut short by it.
import Adw from 'gi://Adw?version=1';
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

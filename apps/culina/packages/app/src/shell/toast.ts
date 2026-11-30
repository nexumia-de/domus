// One quiet message at a time, with an optional action (Undo): the toast of the shared frame
// (`@nexumia-de/hospes/frame`, 5 s, 8 s with an action, held while the focus is in it). What is
// Culina's here: it goes away when the user goes to another screen, and while it shows the page
// has room under its last row (`--toast-space`), so the toast never covers it.
import { createToaster, type ToastAction, type Toaster } from '@nexumia-de/hospes/frame';
import { el } from './el';

export type { ToastAction };

/** A screen change this soon after a toast belongs to the action that showed it (Save, then the detail screen). */
const SAME_ACTION_MS = 500;
let toaster: Toaster | undefined;
let shownAt = 0;

/** Room under the last row of the page for as long as the toast shows. */
const keepRoom = (node: HTMLElement): void => {
  const style = document.documentElement.style;
  if (node.childElementCount === 0) style.removeProperty('--toast-space');
  else
    style.setProperty(
      '--toast-space',
      `calc(${node.getBoundingClientRect().height}px + var(--sp-3))`,
    );
};

/** The user went to another screen: the toast and its Undo are over. */
export const dismissToast = (): void => {
  if (toaster === undefined || toaster.node.childElementCount === 0) return;
  if (Date.now() - shownAt < SAME_ACTION_MS) return;
  toaster.clear();
};

export const mountToast = (root: HTMLElement): void => {
  const made = createToaster();
  toaster = made;
  // The frame's toast stands at the lower edge of a positioned container: above the bottom bar.
  const host = el('div', 'toast-host');
  host.append(made.node);
  root.append(host);
  // The frame clears the toast by itself (its time, its action): the room follows what it holds.
  if (typeof MutationObserver === 'function')
    new MutationObserver(() => keepRoom(made.node)).observe(made.node, { childList: true });
};

export const showToast = (message: string, action?: ToastAction): void => {
  if (toaster === undefined) return;
  toaster.say(message, action);
  shownAt = Date.now();
  keepRoom(toaster.node);
};

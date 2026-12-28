// One quiet message at a time, with an optional action (Undo): the frame's toast (hospes), reached
// from any screen. It goes away when the user goes to another screen.
import type { Frame } from './frame';

export interface ToastAction {
  label: string;
  run(): void;
}

/** A screen change this soon after a toast belongs to the action that showed it (Save, then the detail screen). */
const SAME_ACTION_MS = 500;
let frame: Pick<Frame, 'say' | 'clearToast'> | undefined;
let shownAt = 0;

export const mountToast = (shown: Pick<Frame, 'say' | 'clearToast'>): void => {
  frame = shown;
};

/** The user went to another screen: the toast and its Undo are over. */
export const dismissToast = (): void => {
  if (Date.now() - shownAt < SAME_ACTION_MS) return;
  frame?.clearToast();
};

/** What the toast speaks of is no longer what is shown (another space was chosen): it goes at once, however new. */
export const clearToast = (): void => frame?.clearToast();

export const showToast = (message: string, action?: ToastAction): void => {
  shownAt = Date.now();
  frame?.say(message, action);
};

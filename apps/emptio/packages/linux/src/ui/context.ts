import type { NativeStrings } from '../strings';
import type { App, Lang, Prefs, Strings } from '@emptio/app/core';

/** What every page gets. `Gtk` and `Adw` objects are untyped here (packages/gjs/src/gi.d.ts). */
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Ui {
  app: App;
  t: Strings;
  /** The native app's own texts and the ones shared with the other native apps. */
  n: NativeStrings;
  lang: Lang;
  prefs: Prefs;
  now: () => string;
  /** The window's navigation view: pages are pushed onto it, so swiping back works. */
  nav: any;
  /** Pushes a page and redraws it on every change while it is there. */
  push(made: Page): void;
  window: any;
  /** A toast at the bottom in place of the one before; `undo` adds its button. */
  toast(text: string, undo?: { label: string; run: () => void }): void;
  /** Takes the toast away, with its Undo. */
  clearToast(): void;
  /** A toast about something that is no action of the person; not said while an Undo shows. */
  notice(text: string): void;
}

/** A page of the navigation view and what redraws it when the app's state changed. */
export interface Page {
  page: any;
  update(): void;
}

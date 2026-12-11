// No text field has the focus when the window opens or a page is pushed (the toolkit's rule).
// GTK gives the first focusable widget of a window the focus, and libadwaita's navigation view
// moves it into a pushed page (src/adw-navigation-view.c, switch_page: the page's first
// focusable child), so a page that starts with a field opens with it focused: on a phone the
// on-screen keyboard covers the page and a stray key overwrites the field. A field takes the
// focus when it is tapped, or by Tab. Going back is left alone: the page underneath gets back
// the widget it had (the row that was tapped), as libadwaita does.
/* eslint-disable @typescript-eslint/no-explicit-any */

/** Call after `window.present()`: unfocuses now and after every page pushed onto `nav`. */
export function keepFocusOff(window: any, nav: any): void {
  window.set_focus(null);
  nav.connect('pushed', () => window.set_focus(null));
}

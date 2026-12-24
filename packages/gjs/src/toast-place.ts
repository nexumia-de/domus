// Where a toast of the window stands: above the bottom bar of the shown page, with room under the
// last row of what scrolls (root docs/design.md, "A toast covers nothing"). The overlay is around the
// navigation view, so that a toast outlives a page; the bar belongs to the page. So the bar is
// measured: apps and pages have bars of other heights, and one can grow while a toast shows.
// The same style sheet limits the corners of every toast of the app, a dialog's own too.
import Adw from 'gi://Adw?version=1';
import Gdk from 'gi://Gdk?version=4.0';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** The style class of a page's scrolling column: it gets room under its last row. */
export const TOAST_ROOM = 'toast-room';
const PLACED = 'toast-place';
/** Between the toast and the bar, or the window's edge on a page without one. */
const GAP = 12;
/** The height of a toast's button and the padding around it (libadwaita 1.5 to 1.7). */
const BUTTON = 34;
const PADDING = 12;
/**
 * The largest radius of a toast's corners. libadwaita rounds a toast to a pill, however high it is, so
 * that the corners of one with many lines reach into its text (issue 322). A pill of 60 px has this
 * radius, so a toast of one line looks as before, also with text at twice the size; the letters,
 * 18 px from the side and 6 px from the top, stay on it up to 38 px.
 */
const CORNER = 30;

const cssFor = (bar: number, text: number): string => `
toast { border-radius: ${CORNER}px; }
.${PLACED} > toast { margin-bottom: ${bar + GAP}px; }
.has-toast .${TOAST_ROOM} { padding-bottom: ${Math.max(BUTTON, text) + PADDING}px; }
`;

/**
 * Keeps the toasts of `overlay` above the bottom bar of the page `nav` shows.
 * @returns Takes the height of the next toast's text, for the room under the last row; 0 for one
 *   line.
 */
export function placeToasts(overlay: any, nav: any): (text: number) => void {
  const provider = new Gtk.CssProvider();
  Gtk.StyleContext.add_provider_for_display(
    Gdk.Display.get_default(),
    provider,
    Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION,
  );
  overlay.add_css_class(PLACED);
  let view: any = null;
  let handler = 0;
  let height = 0;
  let placed = cssFor(0, height);
  let waiting = false;
  provider.load_from_string(placed);
  // The bar says its height while GTK allocates the page. A margin changed there reaches the toast
  // in the same pass, with the size measured before it: less than the margin, and GTK logs criticals
  // (issue 268). So the style changes at the start of the next frame, before that frame's layout. A
  // page just pushed has no size yet: until it has, the toast stays where it is.
  const place = (): void => {
    if (waiting) return;
    waiting = true;
    overlay.add_tick_callback(() => {
      if (view !== null && view.get_height() === 0) return GLib.SOURCE_CONTINUE;
      waiting = false;
      const css = cssFor(view === null ? 0 : view.get_bottom_bar_height(), height);
      if (css !== placed) {
        placed = css;
        provider.load_from_string(css);
      }
      return GLib.SOURCE_REMOVE;
    });
  };
  const follow = (): void => {
    if (view !== null) view.disconnect(handler);
    const child = nav.get_visible_page()?.get_child() ?? null;
    view = child instanceof Adw.ToolbarView ? child : null;
    if (view !== null) handler = view.connect('notify::bottom-bar-height', place);
    place();
  };
  nav.connect('notify::visible-page', follow);
  follow();
  return (text) => {
    height = text;
    place();
  };
}

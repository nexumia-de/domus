// A redraw replaces every element, so a menu that is open would close under the
// finger when the page redraws by itself (a sync, a read that ends late). At the
// same address it is opened again; a redraw that goes elsewhere leaves it closed.

import { openMenuKey, showMenu } from '../components/menu-button';
import { type Route } from '../router';

/** The address of the last draw. */
let drawn = '';

/** The menu to open again after this redraw. Called once per draw, before the page is replaced. */
export function captureMenu(root: HTMLElement, route: Route): string | null {
  const same = route.hash === drawn;
  drawn = route.hash;
  return same ? openMenuKey(root) : null;
}

/** Opens it in the new page, before the focus goes back: a hidden entry cannot take it. */
export function restoreMenu(root: HTMLElement, captured: string | null): void {
  if (captured !== null) showMenu(root, captured);
}

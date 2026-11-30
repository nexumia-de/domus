// Culina's wiring of the header of the shared frame (`@nexumia-de/hospes/frame`): the page title
// as the one h1, the back arrow of a subpage, the actions of the page and the gear to Settings.
// The pieces are made once; a screen names its head (page-head.ts) and nothing of a header is
// built here or in a screen.
import { createHeader, headerLink } from '@nexumia-de/hospes/frame';
import { hashFor, type Route } from '../router';
import { strings } from '../strings';
import type { PageBack, PageHead } from './page-head';

export interface Frame {
  /** The header, a banner landmark. */
  node: HTMLElement;
  /** The page's one h1; it takes the focus after a change of screen. */
  heading: HTMLElement;
  show(head: PageHead): void;
  /** Marks the gear on the settings screens. */
  setCurrent(route: Route): void;
}

/** The attribute of the back arrow: `narrow` where it hides from 720 px (shell.css). */
export const BACK_ATTR = 'data-back';

/** A plain click: the main button and no modifier key (another opens a new tab or window). */
const plain = (event: MouseEvent): boolean =>
  event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;

export const createFrame = (): Frame => {
  const header = createHeader();
  header.heading.tabIndex = -1;
  // On a phone Settings is the gear of the header; from 720 px it is the last entry of the rail.
  const gear = headerLink(strings.nav.settings, 'settings', hashFor('settings'), {
    'data-header': 'settings',
  });
  // The arrow is a link to where it leads, also in a new tab; a way back that is the browser's
  // (the list a dish was opened from, as it was left) goes back in the history on a plain click.
  let back: PageBack | undefined;
  header.node.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (back?.history !== true || !plain(event) || target?.closest(`[${BACK_ATTR}]`) == null)
      return;
    event.preventDefault();
    window.history.back();
  });
  return {
    node: header.node,
    heading: header.heading,
    show(head) {
      back = head.back;
      header.show({
        title: head.title,
        ...(back === undefined
          ? {}
          : {
              back: {
                label: back.label,
                href: back.href,
                attrs: { [BACK_ATTR]: back.narrow === true ? 'narrow' : 'page' },
              },
            }),
        actions: [...(head.actions ?? []), gear],
      });
    },
    setCurrent(route) {
      if (route === 'settings') gear.setAttribute('aria-current', 'page');
      else gear.removeAttribute('aria-current');
    },
  };
};

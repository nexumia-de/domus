import { createNav as createFrameNav } from '@nexumia-de/hospes/frame';
import { icon } from '../icons/icons';
import { hashFor, NAV_ENTRIES, NAV_ROUTE, type NavEntry } from '../router';
import { strings } from '../strings';

export interface Nav {
  element: HTMLElement;
  /**
   * Marks `entry`, the destination the screen is shown under (`navEntryFor`; a dish screen keeps
   * the one it was opened from), with aria-current="page"; none on the settings screens, whose
   * mark is the gear in the header (frame.ts).
   */
  setCurrent(entry: NavEntry | undefined): void;
}

/**
 * The frame's navigation with three destinations (Cook, Notebook, Ratios;
 * docs/decisions/cook-screen.md): the bottom bar on phones, the rail from 720 px (CSS only).
 * Settings is the gear in the header at every width.
 */
export const createNav = (): Nav => {
  const nav = createFrameNav(
    strings.nav.label,
    NAV_ENTRIES.map((entry) => ({
      id: entry,
      label: strings.nav[entry],
      href: hashFor(NAV_ROUTE[entry]),
      icon: icon(entry),
    })),
  );
  // The page layout places it (styles/shell.css).
  nav.node.classList.add('app-nav');
  return { element: nav.node, setCurrent: (entry) => nav.show(entry) };
};

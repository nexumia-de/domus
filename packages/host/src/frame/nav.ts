// The navigation of an app with several destinations: a bar at the bottom below 720 px, a rail
// on the left from 720 px (CSS decides, design D3). Settings is not an entry: it is the gear in
// the header. The current destination is marked by the accent, bold text and a filled pill, and
// by aria-current="page" (docs/design.md#frame).
import { el } from './dom';

export interface NavEntry {
  id: string;
  label: string;
  /** Where the entry goes; `show` can change it (an app that reopens a destination where it was left). */
  href: string;
  /** A line icon on the 24 px grid, hidden from readers. */
  icon: SVGElement;
}

export interface FrameNav {
  node: HTMLElement;
  /**
   * Marks `current` (an entry's id; undefined marks none) and sets the addresses in `hrefs`
   * (by id; an entry not named keeps its address).
   */
  show(current: string | undefined, hrefs?: Readonly<Record<string, string>>): void;
}

export function createNav(label: string, entries: readonly NavEntry[]): FrameNav {
  const links = new Map<string, HTMLAnchorElement>();
  const list = el(
    'ul',
    { class: 'fr-nav-list' },
    ...entries.map((entry) => {
      entry.icon.classList.add('fr-icon');
      entry.icon.setAttribute('aria-hidden', 'true');
      const link = el(
        'a',
        { class: 'fr-nav-link', href: entry.href, 'data-focus': `nav-${entry.id}` },
        el('span', { class: 'fr-nav-pill' }, entry.icon),
        el('span', { class: 'fr-nav-label' }, entry.label),
      );
      links.set(entry.id, link);
      return el('li', {}, link);
    }),
  );
  const node = el('nav', { class: 'fr-nav', 'aria-label': label }, list);
  return {
    node,
    show(current, hrefs = {}) {
      for (const [id, link] of links) {
        if (id === current) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
        const href = hrefs[id];
        if (href !== undefined) link.setAttribute('href', href);
      }
    },
  };
}

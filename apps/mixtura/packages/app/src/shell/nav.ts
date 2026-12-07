import { createNav } from '@nexumia-de/hospes/frame';
import { type AppState } from '../app-state';
import { destinationOf, destinations } from '../destinations';
import { strings } from '../strings';

/** The frame's navigation: a bottom bar on a phone, a rail from 720 px (CSS decides). */
export function nav(state: AppState): HTMLElement {
  const active = destinationOf(state.route);
  const inBar = destinations.filter((dest) => dest.inBar && dest.icon);
  const bar = createNav(
    strings.navLabel,
    inBar.map((dest) => ({
      id: dest.id,
      label: dest.label,
      href: dest.root,
      icon: (dest.icon as () => SVGElement)(),
    })),
  );
  // The active destination pops its stack to the list; others reopen where they were left.
  bar.show(
    active ?? undefined,
    Object.fromEntries(
      inBar.map((dest) => [
        dest.id,
        dest.id === active ? dest.root : (state.lastRoute[dest.id] ?? dest.root),
      ]),
    ),
  );
  return bar.node;
}

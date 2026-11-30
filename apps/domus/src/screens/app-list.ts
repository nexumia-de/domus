// The apps of the address as cards on Home: the app's own icon (which carries its accent), its
// name, one line on what it is for, and a chevron (styles/components.css) that says it opens.
import { h } from '../dom';
import type { Strings } from '../strings';

/**
 * Where an app keeps its icon: every app's build writes `icons/icon.svg` into its folder, and
 * the site check (`npm run e2e:site`) loads each one from the built address.
 */
const iconOf = (href: string): string => `${href}icons/icon.svg`;

export function appList(t: Strings): HTMLElement {
  const apps = h('ul', { class: 'apps', 'aria-label': t.home.appsLabel });
  for (const app of t.home.apps) {
    // Decorative: the name is right next to it.
    const icon = h('img', {
      class: 'app-icon',
      src: iconOf(app.href),
      alt: '',
      width: 40,
      height: 40,
    });
    apps.append(
      h(
        'li',
        {},
        h(
          'a',
          { href: app.href },
          icon,
          h(
            'span',
            { class: 'app-text' },
            h('span', { class: 'name' }, app.name),
            h('span', { class: 'what' }, app.what),
          ),
        ),
      ),
    );
  }
  return apps;
}

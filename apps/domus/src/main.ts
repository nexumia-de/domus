import { createHeader, headerLink } from '@nexumia-de/hospes/frame';
import { realDeps } from './deps';
import { h } from './dom';
import { currentLang, stringsFor } from './lang';
import { hashFor, parseHash, type Route } from './router';
import { accessScreen } from './screens/access';
import { connectScreen } from './screens/connect';
import type { Ctx, PageHead } from './screens/context';
import { createScreen } from './screens/create';
import { homeScreen } from './screens/home';
import { inviteScreen } from './screens/invite';
import { joinScreen } from './screens/join';
import { settingsScreen } from './screens/settings';
import { spaceScreen } from './screens/space';

const lang = currentLang();
const t = stringsFor(lang);
document.documentElement.lang = lang;
document.title = t.appName;

const root = document.getElementById('app');
if (root) {
  const skip = h('a', { class: 'skip-link', href: '#main' }, t.skip);
  const main = h('main', { id: 'main', class: 'app-main', tabindex: '-1' });
  skip.addEventListener('click', (event) => {
    // The hash is the route, so move focus instead of navigating.
    event.preventDefault();
    main.focus();
  });
  // The frame's header: the page's title, back on a subpage, and the gear to Settings.
  const header = createHeader();
  header.heading.tabIndex = -1;
  const settingsLink = headerLink(t.nav.settings, 'settings', hashFor.settings, {
    'data-testid': 'settings',
  });
  root.append(skip, header.node, main);

  let route: Route = parseHash(window.location.hash);
  /** Counts the pages drawn, so that a screen that has been left cannot change the header. */
  let page = 0;
  const headOf =
    (mine: number) =>
    (head: PageHead): void => {
      if (mine !== page) return;
      const { back } = head;
      // Drawing the header again moves its nodes; the title keeps the focus it had.
      const focused = document.activeElement === header.heading;
      header.show({
        title: head.title,
        ...(back
          ? { back: { ...back, label: t.common.back, attrs: { 'data-testid': 'back' } } }
          : {}),
        actions: [settingsLink],
      });
      if (focused) header.heading.focus();
      if (route.name === 'settings') settingsLink.setAttribute('aria-current', 'page');
      else settingsLink.removeAttribute('aria-current');
      document.title = route.name === 'home' ? t.appName : `${head.title} - ${t.appName}`;
    };

  const base: Omit<Ctx, 'head'> = {
    t,
    lang,
    deps: realDeps(),
    base: () => `${window.location.origin}${window.location.pathname}`,
    go: (hash, replace = false) => {
      if (replace) {
        window.history.replaceState(null, '', hash);
        render(false);
      } else window.location.hash = hash;
    },
    flash: { text: undefined },
  };

  const screenFor = (ctx: Ctx): HTMLElement => {
    switch (route.name) {
      case 'home':
        return homeScreen(ctx);
      case 'new':
        return createScreen(ctx);
      case 'space':
        return spaceScreen(ctx, route.id);
      case 'invite':
        return inviteScreen(ctx, route.id);
      case 'access':
        return accessScreen(ctx, route.id);
      case 'connect':
        return connectScreen(ctx, route.id);
      case 'join':
        return joinScreen(ctx, route.fragment);
      case 'settings':
        return settingsScreen(ctx);
    }
  };

  function render(focusHeading: boolean): void {
    route = parseHash(window.location.hash);
    page += 1;
    const ctx: Ctx = { ...base, head: headOf(page) };
    // Until the screen says more, the header names the app.
    ctx.head({ title: t.appName });
    main.replaceChildren(screenFor(ctx));
    if (focusHeading) header.heading.focus();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', () => render(true));
  render(false);
}

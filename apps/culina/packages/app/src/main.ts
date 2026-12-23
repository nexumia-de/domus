import { loadContent } from './classics/content';
import { currentLang } from './classics/lang';
import { onStockStatus, startNotebook, stockOnline, subscribe, wakeStock } from './notebook';
import { e2eNow } from './store/e2e-clock';
import { startRouter } from './router';
import { classicsRedirect } from './screens/classics/classics-list';
import { cookRedirect } from './screens/cook/redirect';
import { mountShell } from './shell/shell';
import { strings } from './strings';
import { registerServiceWorker } from './sw-register';

// The language of the app's own texts is chosen once, when it starts (strings.ts).
document.documentElement.lang = currentLang();
document.title = strings.appName;

const root = document.getElementById('app');
if (root) {
  const shell = mountShell(root);
  // The store is opened and read before the first screen: the screens read the notebook in memory.
  const now = e2eNow(window.location.search);
  void Promise.all([
    startNotebook(now === undefined ? {} : { now }).catch(() => undefined),
    loadContent(),
  ]).then(() => {
    subscribe(shell.refresh);
    // The sync icon in the header follows the stock's sync and the connection.
    onStockStatus(shell.updateSync);
    window.addEventListener('offline', shell.updateSync);
    // Stock is shared with the household: read it again when the page comes to the front.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') wakeStock();
    });
    window.addEventListener('online', stockOnline);
    window.addEventListener('online', shell.updateSync);
    startRouter(
      window,
      ({ route, param, action, initial }) => shell.show(route, param, !initial, action),
      // The old addresses: the classics' lists, and #/cook/use-up (#/start opens the default, Today).
      (route, param) => classicsRedirect(route, param) ?? cookRedirect(route, param),
    );
  });
  registerServiceWorker();
  if (new URLSearchParams(window.location.search).has('e2e-store')) void import('./store/e2e-hook');
}

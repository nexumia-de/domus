// The language and theme choices in the footer of every page, the frame's segmented buttons with
// the words every app uses. A new language reloads the page, because the app's texts are chosen
// once when it starts.
import { displayDe, displayEn, displaySettings } from '@nexumia-de/hospes/frame';
import { h } from '../dom';
import {
  applyTheme,
  browserStore,
  readLangChoice,
  readTheme,
  writeLangChoice,
  writeTheme,
} from '../prefs';
import type { Lang } from '../prefs';
import type { Strings } from '../strings';

export function displayFooter(t: Strings, lang: Lang): HTMLElement {
  const store = browserStore();
  return h(
    'footer',
    { class: 'app-footer' },
    h(
      'div',
      { role: 'group', 'aria-label': t.display.legend },
      displaySettings({
        texts: lang === 'de' ? displayDe : displayEn,
        lang: {
          current: readLangChoice(store),
          pick: (choice) => {
            const kept = writeLangChoice(store, choice);
            if (kept) window.location.reload();
            return kept;
          },
        },
        theme: {
          current: readTheme(store),
          pick: (theme) => {
            applyTheme(document.documentElement, theme);
            return writeTheme(store, theme);
          },
        },
      }),
    ),
  );
}

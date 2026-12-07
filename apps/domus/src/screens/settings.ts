// Settings: language and theme (the frame's pieces, the words of every app), what Household is,
// and reporting a problem. A new language reloads the page, because the texts are chosen once
// when the app starts.
import { feedbackDe, feedbackEn } from '@nexumia-de/hospes';
import { displayDe, displayEn, displaySettings, openReportDialog } from '@nexumia-de/hospes/frame';
import { h } from '../dom';
import {
  applyTheme,
  browserStore,
  readLangChoice,
  readTheme,
  writeLangChoice,
  writeTheme,
} from '../prefs';
import { hashFor } from '../router';
import type { Ctx } from './context';
import { button } from './parts';

export function settingsScreen(ctx: Ctx): HTMLElement {
  const { t } = ctx;
  const s = t.settings;
  const store = browserStore();
  const feedback = ctx.lang === 'de' ? feedbackDe : feedbackEn;
  ctx.head({ title: s.title, back: { href: hashFor.home } });
  return h(
    'div',
    { class: 'screen' },
    h('h2', {}, s.display),
    displaySettings({
      texts: ctx.lang === 'de' ? displayDe : displayEn,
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
    h('h2', {}, s.about),
    h('p', {}, s.aboutText),
    // Report a problem or an idea as a GitHub issue (docs/feedback.md in the root).
    h(
      'p',
      {},
      button(
        feedback.open,
        () =>
          openReportDialog({
            texts: feedback,
            appName: t.appName,
            app: 'Household',
            version: 'web',
          }),
        { testid: 'report' },
      ),
    ),
    h('p', { class: 'muted' }, s.licence),
  );
}

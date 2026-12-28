// Settings: which space's list is shown and how each is kept in step, the
// KitchenOwl list of the shown space, language and theme (the frame's
// pieces), what the app is, and reporting a problem.
import { STARTING_CATEGORIES_SOURCE } from '@emptio/engine';
import { feedbackDe, feedbackEn, householdHref, parseLangChoice } from '@nexumia-de/hospes';
import { displayDe, displayEn, displaySettings, openReportDialog } from '@nexumia-de/hospes/frame';
import { button, h } from '../dom';
import { statusText } from '../list/status';
import { KEYS, applyTheme, themeOf } from '../prefs';
import { hashFor } from '../router';
import type { Ctx, Screen } from './context';
import { kitchenowlSection } from './kitchenowl';

export function settingsScreen(ctx: Ctx): Screen {
  const { app, t, prefs } = ctx;
  const feedback = ctx.lang === 'de' ? feedbackDe : feedbackEn;
  const spaces = h('div', { class: 'spaces' });
  const kitchenowl = kitchenowlSection(ctx);

  // Each space links to itself in Household; the plain link only when no space is listed, so
  // the same app is not offered twice in a row (issue 103).
  const household = h(
    'p',
    {},
    h('a', { class: 'plain-link', href: householdHref() }, t.settings.household),
  );

  function drawSpaces(): void {
    const state = app.state();
    household.hidden = state.spaces.length > 0;
    // A radio keeps its focus while only a status changes.
    const focused = (document.activeElement as HTMLInputElement | null)?.value;
    spaces.replaceChildren(
      h(
        'fieldset',
        { class: 'choices' },
        h('legend', { class: 'form-label' }, t.settings.shown),
        ...state.spaces.map((space) => {
          const input = h('input', {
            type: 'radio',
            name: 'space',
            value: space.id,
            checked: space.id === state.space?.id,
          });
          input.addEventListener('change', () => {
            if (input.checked) ctx.showSpace(space.id);
          });
          return h(
            'div',
            { class: 'choice' },
            h(
              'label',
              { class: 'choice-label' },
              input,
              h(
                'span',
                {},
                h('span', { class: 'choice-name' }, space.name),
                h(
                  'span',
                  { class: 'choice-status' },
                  statusText(t.status, app.status(space.id), ctx.now(), ctx.isOnline()),
                ),
              ),
            ),
            h(
              'a',
              { class: 'choice-link', href: householdHref(space.id) },
              t.settings.manage(space.name),
            ),
          );
        }),
      ),
    );
    if (focused !== undefined) {
      spaces.querySelector<HTMLElement>(`input[value="${CSS.escape(focused)}"]`)?.focus();
    }
  }

  const notKept = h('p', { class: 'notice notice-error', role: 'alert', hidden: true });

  // Whether the app syncs by itself (docs/behaviour.md#sync); the choice of this device.
  const auto = h('input', {
    type: 'checkbox',
    role: 'switch',
    class: 'switch',
    id: 'auto-sync',
    'aria-describedby': 'auto-sync-hint',
    checked: app.autoSync(),
  });
  auto.addEventListener('change', () => {
    notKept.hidden = app.setAutoSync(auto.checked);
    notKept.textContent = t.settings.notKept;
  });
  const syncSection = [
    h('h2', {}, t.settings.sync),
    h(
      'label',
      { class: 'switch-row' },
      h(
        'span',
        { class: 'switch-text' },
        h('span', { class: 'switch-name' }, t.settings.autoSync),
        h('span', { class: 'switch-hint', id: 'auto-sync-hint' }, t.settings.autoSyncHint),
      ),
      auto,
    ),
    h(
      'p',
      {},
      button(t.settings.syncNow, () => void app.syncNow()),
    ),
  ];

  const node = h(
    'div',
    { class: 'screen screen-settings' },
    h('h2', {}, t.settings.spaces),
    h('p', { class: 'muted' }, t.settings.spacesIntro),
    spaces,
    household,
    h('h2', {}, t.settings.categories),
    h('p', { class: 'muted' }, t.settings.categoriesIntro),
    h(
      'p',
      {},
      h('a', { class: 'plain-link', href: hashFor.categories }, t.settings.categoriesOpen),
    ),
    ...syncSection,
    kitchenowl.node,
    h('h2', {}, t.settings.display),
    // Language and theme: the same control and words in every app (the frame's).
    displaySettings({
      texts: ctx.lang === 'de' ? displayDe : displayEn,
      lang: {
        current: parseLangChoice(prefs.get(KEYS.lang)),
        pick: (value) => {
          const kept = prefs.set(KEYS.lang, value);
          // The texts are chosen once at the start; the page reads them again.
          if (kept) window.location.reload();
          return kept;
        },
      },
      theme: {
        current: themeOf(prefs.get(KEYS.theme)),
        pick: (value) => {
          applyTheme(document.documentElement, value);
          return prefs.set(KEYS.theme, value);
        },
      },
    }),
    notKept,
    h('h2', {}, t.settings.about),
    h('p', {}, t.settings.aboutText),
    // Report a problem or an idea as a GitHub issue (docs/feedback.md in the root).
    h(
      'p',
      {},
      button(feedback.open, () =>
        openReportDialog({
          texts: feedback,
          appName: t.appName,
          app: 'Shopping List',
          version: 'web',
        }),
      ),
    ),
    h('p', { class: 'muted' }, t.settings.licence),
    h('p', { class: 'muted' }, `${t.settings.categoriesSource} ${STARTING_CATEGORIES_SOURCE}`),
  );
  drawSpaces();
  const update = (): void => {
    drawSpaces();
    auto.checked = app.autoSync();
    kitchenowl.update();
  };
  return { node, title: () => t.settings.title, update };
}

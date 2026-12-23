// Settings and About (built by #17), with Report a Problem. Choosing a value applies at once.

import { ALCOHOL_PRESETS, type AlcoholPreset } from '@mixtura/engine';
import { feedbackDe, feedbackEn, householdHref } from '@nexumia-de/hospes';
import {
  displayDe,
  displayEn,
  displaySettings,
  openReportDialog,
  segmented,
} from '@nexumia-de/hospes/frame';
import { type Theme, type Units } from '../../app-state';
import { type YesNo } from '../../store';
import { h, icon } from '../../dom';
import { appLang, readLangChoice, writeLangChoice } from '../../lang';
import { type Screen, type ScreenContext } from '../../screen';
import { strings } from '../../strings';
import { saveShortcuts } from '../../shortcuts-pref';
import { version } from '../../version';
import { dataRow, dataView, reminderBanner } from './data';

/** A choice of a few as the frame's segmented buttons (design D2), the words of the app. */
function choice<V extends string>(
  name: string,
  label: string,
  values: Record<V, string>,
  current: V,
  pick: (value: V) => void,
): HTMLElement {
  const options = (Object.keys(values) as V[]).map((value) => ({ value, label: values[value] }));
  return segmented({ name, label, options, current, pick });
}

function presetLabels(
  presets: readonly AlcoholPreset[],
  text: (p: AlcoholPreset) => string,
): Record<string, string> {
  return Object.fromEntries(presets.map((p) => [p.id, text(p)]));
}

function alcoholSettings({ state, store }: ScreenContext): HTMLElement[] {
  const s = strings.settings;
  const chosen = (list: readonly AlcoholPreset[], id: string): AlcoholPreset =>
    list.find((p) => p.id === id) ?? (list[0] as AlcoholPreset);
  const without = chosen(ALCOHOL_PRESETS.without, state.alcoholWithout);
  const low = chosen(ALCOHOL_PRESETS.low, state.alcoholLow);
  return [
    choice<string>(
      'alcohol-without',
      s.alcoholWithout,
      presetLabels(ALCOHOL_PRESETS.without, (p) => s.presetWithout(p.maxPct, p.bound ?? 'upTo')),
      without.id,
      (alcoholWithout) => store.set({ alcoholWithout }),
    ),
    choice<string>(
      'alcohol-low',
      s.alcoholLow,
      presetLabels(ALCOHOL_PRESETS.low, (p) => s.presetLow(p.maxPct)),
      low.id,
      (alcoholLow) => store.set({ alcoholLow }),
    ),
    h('span', { class: 'hint' }, s.alcoholHint),
    h(
      'span',
      { class: 'hint', id: 'alcohol-basis' },
      s.alcoholBasis(without.evidence, low.evidence),
    ),
  ];
}

function buyNextSettings({ state, store }: ScreenContext): HTMLElement[] {
  const s = strings.settings;
  return [
    choice<YesNo>(
      'buy-next-drafts',
      s.buyNextDrafts,
      s.yesNo,
      state.buyNextDrafts,
      (buyNextDrafts) => store.set({ buyNextDrafts }),
    ),
    choice<YesNo>(
      'buy-next-retired',
      s.buyNextRetired,
      s.yesNo,
      state.buyNextRetired,
      (buyNextRetired) => store.set({ buyNextRetired }),
    ),
    h('span', { class: 'hint' }, s.buyNextHint),
  ];
}

function navRow(href: string, title: string, sub: string): HTMLElement {
  return h(
    'a',
    { class: 'row', href },
    h(
      'span',
      { class: 'row-main' },
      h('span', { class: 'row-title' }, title),
      h('span', { class: 'row-sub' }, sub),
    ),
    h('span', { class: 'row-chev' }, icon([['path', { d: 'M9 5l7 7-7 7' }]])),
  );
}

function settings(context: ScreenContext): HTMLElement {
  const { state, store, data } = context;
  const s = strings.settings;
  return h(
    'div',
    { class: 'stack' },
    reminderBanner(state, data.exchange),
    h(
      'div',
      { class: 'card' },
      // Language and theme: the same control and words in every app (the frame's).
      displaySettings({
        texts: appLang === 'de' ? displayDe : displayEn,
        lang: {
          current: readLangChoice(),
          pick: (choice) => {
            // The texts are chosen when the app starts (lang.ts).
            const kept = writeLangChoice(choice);
            if (kept) location.reload();
            return kept;
          },
        },
        theme: {
          current: state.theme,
          pick: (theme: Theme) => {
            store.set({ theme });
            return true;
          },
        },
      }),
      choice<Units>('units', s.units, s.unitValues, state.units, (units) => store.set({ units })),
      h('span', { class: 'hint' }, s.unitsHint),
      ...alcoholSettings(context),
      ...buyNextSettings(context),
      choice<YesNo>('shortcuts', s.shortcuts, s.yesNo, state.shortcuts, (shortcuts) => {
        saveShortcuts(shortcuts);
        store.set({ shortcuts });
      }),
      h('span', { class: 'hint' }, s.shortcutsHint),
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'label' }, s.storage),
        h(
          'span',
          { class: 'hint', id: 'persistence' },
          state.storage.kind === 'error'
            ? s.storageUnavailable
            : s.storageValues[state.persistence],
        ),
      ),
    ),
    h(
      'div',
      { class: 'card card--flush' },
      dataRow(state),
      navRow(householdHref(), s.household, s.householdHint),
      navRow('#/about', s.about, s.aboutHint),
    ),
  );
}

function about(): HTMLElement {
  const a = strings.about;
  const feedback = appLang === 'de' ? feedbackDe : feedbackEn;
  return h(
    'div',
    { class: 'card' },
    h('h2', {}, strings.appName),
    h('span', {}, `${a.version} ${version}`),
    h('span', {}, a.licence),
    h('span', { class: 'hint' }, a.updates),
    // Report a problem or an idea as a GitHub issue (docs/feedback.md in the root).
    h(
      'button',
      {
        class: 'btn btn--tonal',
        type: 'button',
        onclick: () =>
          openReportDialog({
            texts: feedback,
            appName: strings.appName,
            app: 'Drink Builder',
            version,
          }),
      },
      feedback.open,
    ),
  );
}

export const screens: Screen[] = [
  {
    id: 'data',
    destination: 'settings',
    pushed: true,
    match: (route) =>
      route.path.length === 2 && route.path[0] === 'settings' && route.path[1] === 'data',
    view: (context) => ({ title: strings.titles.data, body: dataView(context) }),
  },
  {
    id: 'settings',
    destination: 'settings',
    pushed: true,
    match: (route) => route.path.length === 1 && route.path[0] === 'settings',
    view: (context) => ({ title: strings.titles.settings, body: settings(context) }),
  },
  {
    id: 'about',
    destination: 'settings',
    pushed: true,
    match: (route) => route.path.length === 1 && route.path[0] === 'about',
    view: () => ({ title: strings.titles.about, body: about() }),
  },
];

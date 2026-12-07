// The part of every settings page that is the same in every app: the theme and, where an app has
// two languages, the language, each as segmented buttons with the shared words. The app keeps the
// value where it keeps its other choices and applies it; this only draws and reports.
import { segmented } from './choice';
import { el } from './dom';
import {
  LANG_CHOICES,
  THEME_CHOICES,
  type DisplayTexts,
  type LangChoice,
  type ThemeChoice,
} from './display-texts';

export interface DisplaySettingsOptions {
  texts: DisplayTexts;
  /** `pick` applies and keeps the theme; false when it could not be kept on this device. */
  theme: { current: ThemeChoice; pick: (theme: ThemeChoice) => boolean };
  /**
   * Left out by an app with one language. `pick` keeps the choice and reloads the page (an app's
   * texts are chosen when it starts); false when it could not be kept.
   */
  lang?: { current: LangChoice; pick: (choice: LangChoice) => boolean };
}

/** The language (first, where there is one) and the theme, and a line when a choice was not kept. */
export function displaySettings(options: DisplaySettingsOptions): HTMLElement {
  const { texts, theme, lang } = options;
  const note = el('p', { class: 'fr-hint', role: 'status' });
  const said = (kept: boolean): void => {
    note.textContent = kept ? '' : texts.notKept;
  };
  return el(
    'div',
    { class: 'fr-display' },
    lang &&
      segmented({
        name: 'lang',
        label: texts.language,
        options: LANG_CHOICES.map((value) => ({ value, label: texts.langs[value] })),
        current: lang.current,
        pick: (value) => said(lang.pick(value)),
      }),
    segmented({
      name: 'theme',
      label: texts.theme,
      options: THEME_CHOICES.map((value) => ({ value, label: texts.themes[value] })),
      current: theme.current,
      pick: (value) => said(theme.pick(value)),
    }),
    note,
  );
}

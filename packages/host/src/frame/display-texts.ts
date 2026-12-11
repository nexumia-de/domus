// The words of the theme and the language, the same in every web app (docs/design.md#copy).
// Pure.
export type ThemeChoice = 'system' | 'light' | 'dark';
export type LangChoice = 'device' | 'en' | 'de';

/** In the order they are offered. */
export const THEME_CHOICES: readonly ThemeChoice[] = ['system', 'light', 'dark'];
export const LANG_CHOICES: readonly LangChoice[] = ['device', 'en', 'de'];

export interface DisplayTexts {
  theme: string;
  themes: Record<ThemeChoice, string>;
  language: string;
  /** A language is named in its own language, in both sets. */
  langs: Record<LangChoice, string>;
  /** Said when the device could not keep a choice (no storage, private mode). */
  notKept: string;
}

export const displayEn: DisplayTexts = {
  theme: 'Theme',
  themes: { system: 'Follow device', light: 'Light', dark: 'Dark' },
  language: 'Language',
  langs: { device: 'Follow device', en: 'English', de: 'Deutsch' },
  notKept: 'The choice could not be kept on this device.',
};

export const displayDe: DisplayTexts = {
  theme: 'Farbschema',
  themes: { system: 'Wie das Gerät', light: 'Hell', dark: 'Dunkel' },
  language: 'Sprache',
  langs: { device: 'Wie das Gerät', en: 'English', de: 'Deutsch' },
  notKept: 'Die Wahl konnte auf diesem Gerät nicht gespeichert werden.',
};

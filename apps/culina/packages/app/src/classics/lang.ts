// The one language setting: follow the device, English or German. It decides the app's own texts
// (strings.ts), the names of ingredients and the content of dishes and notes. Kept in localStorage
// like the theme.
import type { Lang } from '@culina/engine';
import { parseLangChoice, resolveLang, type LangChoice } from '@nexumia-de/hospes';
import { browserStore, type KeyValueStore } from '../prefs';

export const LANG_KEY = 'culina.lang';

export const readLangChoice = (store: KeyValueStore | null): LangChoice => {
  try {
    return parseLangChoice(store?.getItem(LANG_KEY));
  } catch {
    return 'device';
  }
};

/** False when the choice could not be kept (no storage, quota, private mode). */
export const writeLangChoice = (store: KeyValueStore | null, choice: LangChoice): boolean => {
  try {
    if (!store) return false;
    store.setItem(LANG_KEY, choice);
    return true;
  } catch {
    return false;
  }
};

/** The language to show now. */
export const currentLang = (): Lang =>
  resolveLang(readLangChoice(browserStore()), globalThis.navigator?.languages ?? []);

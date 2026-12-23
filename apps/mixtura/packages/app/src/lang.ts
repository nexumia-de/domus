// The language of the app's own texts, chosen once when the app starts: the choice kept on this
// device, else the device's language (the rule every app shares, `resolveLang`). A change of the
// setting reloads the page, so this never changes while the app runs. Kept in localStorage and not
// in the store, because the texts are chosen before the store is open.
import { parseLangChoice, resolveLang, type Lang, type LangChoice } from '@nexumia-de/hospes';

export const LANG_KEY = 'mixtura.lang';

export function readLangChoice(): LangChoice {
  try {
    return parseLangChoice(globalThis.localStorage?.getItem(LANG_KEY));
  } catch {
    return 'device';
  }
}

/** False when the choice could not be kept (storage blocked or full). */
export function writeLangChoice(choice: LangChoice): boolean {
  try {
    localStorage.setItem(LANG_KEY, choice);
    return true;
  } catch {
    return false;
  }
}

export const appLang: Lang = resolveLang(readLangChoice(), globalThis.navigator?.languages ?? []);

/** The shape of a set of texts: the same keys and arguments, any words. */
export type Texts<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { readonly [K in keyof T]: Texts<T[K]> };

/** The set of the app's language. English is the canonical one, German is in `de/`. */
export const inLang = <T>(en: T, de: Texts<T>): Texts<T> =>
  appLang === 'de' ? de : (en as Texts<T>);

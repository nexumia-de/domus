// How numbers and dates are written in the app's language. English keeps the forms the app had: a
// decimal point and the ISO date. Pure but for the language, which the caller may give.
import type { Lang } from '@nexumia-de/hospes';
import { appLang } from './lang';

/** The decimal mark of every number in `text`: a comma in German. */
export const decimal = (text: string, lang: Lang = appLang): string =>
  lang === 'de' ? text.replace(/(\d)\.(\d)/g, '$1,$2') : text;

/** A stored day (`2026-11-17`) as German writes it, `17.11.2026`; anything else stays as it is. */
export const dateDe = (iso: string): string => iso.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3.$2.$1');

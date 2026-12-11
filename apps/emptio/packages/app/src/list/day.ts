// A day as the entry screen says it (issue 103): nothing for today, so the words can say "today",
// otherwise the date in the app's language, "1 Dec 2026" or "1. Dez. 2026", never the ISO form.
// The day is the device's local day, as the person lives it. The web entry screen and the native
// entry page say it the same way.
import type { Lang } from '../prefs';

const FORMATS: Readonly<Record<Lang, Intl.DateTimeFormat>> = {
  en: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  de: new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', year: 'numeric' }),
};

const localDay = (date: Date): string =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

/** The day of `at` in words, or undefined when it is the day of `now` (both ISO times). */
export function dayText(at: string, now: string, lang: Lang): string | undefined {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return at.slice(0, 10);
  if (localDay(date) === localDay(new Date(now))) return undefined;
  return FORMATS[lang].format(date);
}

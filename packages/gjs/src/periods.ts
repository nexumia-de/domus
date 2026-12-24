// The toolkit's page composition rule P8: a text of one sentence (a subtitle, a description,
// a toast) ends without a period; periods only stand between sentences. Pure: the native
// apps' strings tests call it on their texts. A text with a line break is a notice of
// paragraphs and is left alone.

/** Arguments for a text that takes a number or a name. */
const SAMPLE = [2, 3, 4];

/** Abbreviations whose period stays ("vor 5 Min."). */
const ABBREVIATIONS = ['Min.', 'Std.', 'Sek.'];

/** Where a second sentence begins; the period of an initial ("E. Smith") is none. */
const NEXT_SENTENCE = /(?<!(?<!\p{L})\p{Lu})[.!?] [\p{Lu}„“"]/u;

/** Whether `text` is one sentence and ends with a period that P8 leaves out. */
export function hasTrailingPeriod(text: string): boolean {
  if (text.includes('\n') || NEXT_SENTENCE.test(text) || !/[^.]\.$/.test(text)) return false;
  return !ABBREVIATIONS.some((word) => text.endsWith(` ${word}`));
}

/** The dotted paths of the texts in `texts` that are one sentence and end with a period. */
export function trailingPeriods(texts: unknown): string[] {
  const found: string[] = [];
  const walk = (value: unknown, path: string): void => {
    if (typeof value === 'function') {
      walk((value as (...args: unknown[]) => unknown)(...SAMPLE), path);
    } else if (typeof value === 'string') {
      if (hasTrailingPeriod(value)) found.push(path);
    } else if (value !== null && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value))
        walk(inner, path === '' ? key : `${path}.${key}`);
    }
  };
  walk(texts, '');
  return found;
}

/**
 * The text as a native page draws it: one sentence loses its period, a period between two
 * sentences stays. For texts written for the web's paragraphs (an app's web strings, the list
 * package's words); call it where the text is drawn, once it is joined.
 */
export const withoutPeriod = (text: string): string =>
  hasTrailingPeriod(text) ? text.slice(0, -1) : text;

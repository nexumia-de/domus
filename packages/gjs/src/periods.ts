// The toolkit's page composition rule P8: a text of one sentence (a subtitle, a description,
// a toast) ends without a period; periods only stand between sentences. Pure: the native
// apps' strings tests call it on their texts. A text with a line break is a notice of
// paragraphs and is left alone.

/** Arguments for a text that takes a number or a name. */
const SAMPLE = [2, 3, 4];

/** Abbreviations whose period stays ("vor 5 Min."). */
const ABBREVIATIONS = ['Min.', 'Std.'];

/** The dotted paths of the texts in `texts` that are one sentence and end with a period. */
export function trailingPeriods(texts: unknown): string[] {
  const found: string[] = [];
  const walk = (value: unknown, path: string): void => {
    if (typeof value === 'function') {
      walk((value as (...args: unknown[]) => unknown)(...SAMPLE), path);
    } else if (typeof value === 'string') {
      const oneSentence = !value.includes('\n') && !/[.!?] [\p{Lu}„“"]/u.test(value);
      const abbreviation = ABBREVIATIONS.some((word) => value.endsWith(` ${word}`));
      if (oneSentence && /[^.]\.$/.test(value) && !abbreviation) found.push(path);
    } else if (value !== null && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value))
        walk(inner, path === '' ? key : `${path}.${key}`);
    }
  };
  walk(texts, '');
  return found;
}

// A word of the header's title is never broken without a hyphen (docs/frame.md). A title whose
// words fit is left alone. In one with a wider word the browser hyphenates by its dictionary; it has
// none for some words (names, words of another language) and Chromium leaves a capitalised English
// word whole, so those get soft hyphens here.

/** Letters a line keeps before a hyphen, and after it. */
const MIN_BEFORE = 2;
const MIN_AFTER = 3;
const VOWEL = 'aeiouyäöüàáâãåæèéêëìíîïòóôõøœùúûýÿ';
/** What starts a syllable: one sound of several letters, a pair like "br" or "fl", a consonant. */
const ONSET = `(?:sch|ch|ck|ph|sh|th|[bcdfgkpt]r|[bcfgkp]l|[^${VOWEL}'’])`;
/** Vowel, consonants ("ck" is never parted), then what starts the next syllable, before a vowel. */
const SYLLABLE = new RegExp(
  `([${VOWEL}](?:ck|c(?!k)|[^c${VOWEL}'’])*?)(?=${ONSET}[${VOWEL}])`,
  'gi',
);
const WORD = new RegExp(`[\\p{L}'’]{${MIN_BEFORE + MIN_AFTER},}`, 'gu');
const SOFT_HYPHEN = '\u00ad';

/** The word with a soft hyphen at every place it may be divided. */
export const softHyphens = (word: string): string =>
  word.replace(SYLLABLE, (part: string, _head: string, at: number) => {
    const before = at + part.length;
    return before >= MIN_BEFORE && word.length - before >= MIN_AFTER ? part + SOFT_HYPHEN : part;
  });

/** The words of a title that can be divided, the longest first. */
export const longWords = (title: string): string[] =>
  [...new Set(title.normalize('NFC').match(WORD) ?? [])].sort((a, b) => b.length - a.length);

/** Writes the title into the heading; `data-wrap` (frame.css) says what its longest word needs. */
const fit = (heading: HTMLElement, title: string): void => {
  const write = (text: string): void => {
    // The same text again would drop a selection.
    if (heading.textContent !== text) heading.textContent = text;
  };
  const fits = (): boolean => heading.scrollWidth <= heading.clientWidth;
  delete heading.dataset['wrap'];
  // A no-break space (some names have one) gives way before a word does.
  let text = title.normalize('NFC').replaceAll('\u00a0', ' ');
  write(title);
  if (fits()) return;
  heading.dataset['wrap'] = 'hyphens';
  write(text);
  for (const word of longWords(title)) {
    if (fits()) return;
    text = text.replaceAll(word, softHyphens(word));
    write(text);
  }
  if (!fits()) heading.dataset['wrap'] = 'anywhere';
};

/** Keeps the title of a heading fitted, also when its width or the text size changes. */
export const createTitleFit = (heading: HTMLElement): ((title: string) => void) => {
  let title = '';
  let frame: number | undefined;
  if (typeof ResizeObserver !== 'undefined') {
    // In the next frame: a fit changes the height that is observed.
    new ResizeObserver(() => {
      frame ??= requestAnimationFrame(() => {
        frame = undefined;
        fit(heading, title);
      });
    }).observe(heading);
  }
  return (next) => {
    // Drawn again with the same title: the observer above sees it when its room changed.
    if (next === title) return;
    title = next;
    fit(heading, title);
  };
};

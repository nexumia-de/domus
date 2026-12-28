// The words of a hand-over that every app says alike: the button, where it goes, what happened,
// Undo (docs/rules.md, "Handing over and Undo"). English and German; the shopping list is the
// sister app Emptio ("Shopping List", "Einkaufsliste"). Plain, no judging word. Every sentence
// says what the list holds afterwards. Several names are passed as one text, "; " between them,
// "" for none.
import type { HandOverLine, UndoOutcome } from './hand-over';

export interface HandOverTexts {
  offerButton: string;
  /** When the household has more than one space. */
  space: (name: string) => string;
  writeRefused: string;
  /**
   * After the hand-over: `put` were written (added, or `joined` to an entry already there),
   * `already` were on the list for this recipe; `onlyName` when that is all and it is one line.
   */
  summary: (put: number, joined: number, already: number, onlyName?: string) => string;
  /**
   * Undo, against the list as it is: entries taken off it, entries back as they were before this
   * hand-over was added to them, entries left because they were ticked or changed since, and
   * entries no longer on the list.
   */
  undone: (removed: string, restored: string, changed: string, gone: string) => string;
  undoRefused: string;
}

const en: HandOverTexts = {
  offerButton: 'Put on the shopping list',
  space: (name) => `Goes on the shopping list of the space “${name}”.`,
  writeRefused: 'The shopping list could not be written. Nothing was put on it.',
  summary: (put, joined, already, onlyName) => {
    if (put === 0)
      return already === 1 && onlyName !== undefined
        ? `${onlyName}: on the shopping list already.`
        : `All ${already} were on the shopping list already.`;
    const into =
      joined === 0
        ? ''
        : joined === put
          ? `, added to ${put === 1 ? 'an entry' : 'entries'} already there`
          : `, ${joined} of them added to ${joined === 1 ? 'an entry' : 'entries'} already there`;
    const there =
      already === 0 ? '' : ` ${already} ${already === 1 ? 'was' : 'were'} on it already.`;
    return `Put ${put} on the shopping list${into}.${there}`;
  },
  undone: (removed, restored, changed, gone) => {
    const parts = [
      removed === '' ? '' : `Taken off the list: ${removed}.`,
      restored === '' ? '' : `Back as before: ${restored}.`,
      changed === '' ? '' : `Left on the list, ticked or changed since: ${changed}.`,
      gone === '' ? '' : `No longer on the list: ${gone}.`,
    ].filter((p) => p !== '');
    return removed === '' && restored === ''
      ? ['Nothing was taken back.', ...parts].join(' ')
      : parts.join(' ');
  },
  undoRefused: 'The shopping list could not be written. Nothing was taken back.',
};

const de: HandOverTexts = {
  offerButton: 'Auf die Einkaufsliste',
  space: (name) => `Kommt auf die Einkaufsliste des Raums „${name}“.`,
  writeRefused:
    'Die Einkaufsliste konnte nicht geschrieben werden. Es wurde nichts auf die Liste gesetzt.',
  summary: (put, joined, already, onlyName) => {
    if (put === 0)
      return already === 1 && onlyName !== undefined
        ? `${onlyName}: schon auf der Einkaufsliste.`
        : `Alle ${already} standen schon auf der Einkaufsliste.`;
    const into =
      joined === 0
        ? ''
        : joined === put
          ? `, zu ${put === 1 ? 'einem schon vorhandenen Eintrag' : 'schon vorhandenen Einträgen'} hinzugefügt`
          : `, ${joined} davon zu ${joined === 1 ? 'einem schon vorhandenen Eintrag' : 'schon vorhandenen Einträgen'} hinzugefügt`;
    const there =
      already === 0 ? '' : ` ${already} ${already === 1 ? 'stand' : 'standen'} schon darauf.`;
    return `${put} auf die Einkaufsliste gesetzt${into}.${there}`;
  },
  undone: (removed, restored, changed, gone) => {
    const parts = [
      removed === '' ? '' : `Von der Liste genommen: ${removed}.`,
      restored === '' ? '' : `Wieder wie vorher: ${restored}.`,
      changed === '' ? '' : `Auf der Liste gelassen, seither abgehakt oder geändert: ${changed}.`,
      gone === '' ? '' : `Nicht mehr auf der Liste: ${gone}.`,
    ].filter((p) => p !== '');
    return removed === '' && restored === ''
      ? ['Es wurde nichts zurückgenommen.', ...parts].join(' ')
      : parts.join(' ');
  },
  undoRefused: 'Die Einkaufsliste konnte nicht geschrieben werden. Es wurde nichts zurückgenommen.',
};

/** The words by language. */
export const handOverTexts: Readonly<Record<'en' | 'de', HandOverTexts>> = { en, de };

/** The sentence after a hand-over, from what happened to its lines. */
export const handOverSummary = (
  lines: readonly HandOverLine[],
  w: Pick<HandOverTexts, 'summary'>,
): string => {
  const joined = lines.filter((l) => l.outcome === 'joined').length;
  const put = joined + lines.filter((l) => l.outcome === 'added').length;
  const already = lines.filter((l) => l.outcome === 'already');
  return w.summary(put, joined, already.length, already[0]?.name);
};

/** The names of the entries a hand-over wrote: added or joined lines, never `already` ones. */
export const writtenNames = (lines: readonly HandOverLine[]): Map<string, string> =>
  new Map(
    lines.flatMap((l) =>
      l.id !== undefined && (l.outcome === 'added' || l.outcome === 'joined')
        ? [[l.id, l.name] as const]
        : [],
    ),
  );

/**
 * What Undo says, by the entries it wrote (`names`: entry id to the line's name; an `already`
 * line is not among them, as Undo never touches it): taken off the list, back as before, left
 * because ticked or changed since, no longer on the list.
 */
export const undoSaid = (
  names: ReadonlyMap<string, string>,
  done: UndoOutcome,
  w: Pick<HandOverTexts, 'undone'>,
): string => {
  const of = (keys: readonly string[]): string =>
    [...new Set(keys.map((key) => names.get(key) ?? key))].join('; ');
  const restored = new Set(done.restored);
  const gone = new Set(done.gone);
  return w.undone(
    of(done.undone.filter((k) => !restored.has(k))),
    of(done.restored),
    of(done.kept.filter((k) => !gone.has(k))),
    of(done.gone),
  );
};

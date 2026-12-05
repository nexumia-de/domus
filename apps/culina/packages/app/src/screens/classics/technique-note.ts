// The note beside a step: what to watch in one or two sentences; why, the level and the sources
// behind a tap; "I know this" marks the skill as learned. The technique note and the handling note
// are built by the same card. The app proposes only.
import type { Lang, Technique, TechniqueLevel, TechniqueSource } from '@culina/engine';
import { pickText } from '@culina/engine';
import { el } from '../../shell/el';
import { hashFor } from '../../router';
import { appLang } from '../../shared/locale';
import { strings } from '../../strings';
import { citeText } from './cite';

const t = strings.classics;

export interface NoteContent {
  /** The heading of the card; left out where the page already names the technique. */
  heading?: string;
  /** The one or two sentences shown at once. */
  text: string;
  /** A line before the text, for example the amount of a substitute. */
  lead?: string;
  /** Why; the paragraph is left out when there is none. */
  why?: string;
  level: TechniqueLevel;
  sources: readonly TechniqueSource[];
  /** "I know this"; the button is left out when there is none. */
  onKnown?: () => void;
  /** A link to a page with more, for example the technique page; left out when there is none. */
  page?: { href: string; label: string };
}

/** The card: `kind` names its classes (`<kind>-note`, `<kind>-more`, `<kind>-sources`). */
export const noteCard = (kind: string, content: NoteContent): HTMLElement => {
  const note = el('aside', `${kind}-note note-card`);
  const more = el('details', `${kind}-more note-more`);
  more.append(el('summary', undefined, t.noteMore));
  if (content.why !== undefined) more.append(el('p', undefined, content.why));
  more.append(el('h4', undefined, t.noteSources));
  const sources = el('ul', `${kind}-sources note-sources`);
  // A source is kept once per sentence it backs; the reader sees each place once.
  const shown = new Set<string>();
  for (const source of content.sources) {
    const line = t.noteSource(
      t.noteLevel[source.level ?? content.level],
      citeText(source.title, appLang),
      citeText(source.place, appLang),
    );
    const key = `${line}|${source.url ?? ''}|${source.isbn ?? ''}`;
    if (shown.has(key)) continue;
    shown.add(key);
    const item = el('li');
    if (source.url === undefined) {
      // A printed book: nothing to link to, the ISBN names the edition.
      item.append(source.isbn === undefined ? line : t.noteSourceBook(line, source.isbn));
    } else {
      const link = el('a', undefined, line);
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link);
    }
    sources.append(item);
  }
  more.append(sources);
  if (content.heading !== undefined) note.append(el('h3', undefined, content.heading));
  if (content.lead !== undefined) note.append(el('p', 'note-lead', content.lead));
  note.append(el('p', undefined, content.text), more);
  if (content.page !== undefined) {
    const link = el('a', 'family-link note-page', content.page.label);
    link.href = content.page.href;
    note.append(link);
  }
  if (content.onKnown !== undefined) {
    const known = el('button', 'btn quiet', t.iKnowThis);
    known.type = 'button';
    known.addEventListener('click', content.onKnown);
    note.append(known);
  }
  return note;
};

/** The link of a note to the page of its technique. */
export const techniquePageLink = (technique: Technique, lang: Lang): NoteContent['page'] => ({
  href: hashFor('techniques', technique.id),
  label: strings.classics.techniques.pageLink(pickText(technique.name, lang)),
});

/** @param today - True when this is today's learning point of the dish: the note says so. */
export const techniqueNote = (
  technique: Technique,
  lang: Lang,
  onKnown: () => void,
  today = false,
): HTMLElement => {
  const note = noteCard('technique', {
    heading: t.noteHeading(pickText(technique.name, lang)),
    text: pickText(technique.watch, lang),
    why: pickText(technique.why, lang),
    level: technique.level,
    sources: technique.sources,
    onKnown,
    page: techniquePageLink(technique, lang),
  });
  note.dataset.technique = technique.id;
  if (today) note.prepend(el('span', 'note-today', t.pointHeading));
  return note;
};

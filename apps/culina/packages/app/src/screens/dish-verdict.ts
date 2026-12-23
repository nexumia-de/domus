// The verdict after cooking (docs/behaviour.md#verdict-after-cooking): a small prompt with three
// buttons, "Good" / "Okay" / "Not for me", and an optional one-line note. A tap on a button keeps the
// verdict with the note as it stands; "Skip" writes nothing. Used at the end of cooking step by
// step, where Finish has kept the day, and on the dish page (./dish-cooked.ts), where the verdict
// keeps the day too: how it is kept is the caller's (`give`).
import { VERDICT_NOTE_MAX, type FavouriteOrigin, type Verdict } from '@culina/engine';
import { giveVerdict, verdictOf } from '../notebook';
import { el } from '../shell/el';
import { strings } from '../strings';
import type { Result } from '../store/types';
import { storeText } from './editor/store-text';

const t = strings.dishes;

/** The words of the three verdicts. */
export const verdictLabel = (verdict: Verdict): string =>
  verdict === 'good' ? t.verdictGood : verdict === 'okay' ? t.verdictOkay : t.verdictNo;

/** The one quiet line on the dish page: "Last time: good – less salt"; undefined when none. */
export const verdictLine = (origin: FavouriteOrigin, id: string): string | undefined => {
  const given = verdictOf(origin, id);
  return given === undefined
    ? undefined
    : t.verdictLast(verdictLabel(given.verdict).toLowerCase(), given.note);
};

let counter = 0;

/**
 * @param origin - `own` or `shipped`.
 * @param id - The id of the dish; for an own dish any of its versions stands for the dish.
 * @param onDone - Called with the sentence to say when a verdict was kept (or the store's reason it
 *   was not), and with undefined when the prompt was skipped.
 * @param give - Keeps the verdict; the verdict alone unless the caller says otherwise.
 */
export const verdictPrompt = (
  origin: FavouriteOrigin,
  id: string,
  onDone: (text: string | undefined, kept: boolean) => void,
  give: (verdict: Verdict, note: string) => Promise<Result> = (verdict, note) =>
    giveVerdict(origin, id, verdict, note),
): HTMLElement => {
  const box = el('section', 'verdict-prompt');
  const heading = el('p', 'verdict-heading', t.verdictHeading);
  const field = el('input', 'field verdict-note');
  field.type = 'text';
  field.maxLength = VERDICT_NOTE_MAX;
  field.autocomplete = 'off';
  field.id = `verdict-note-${++counter}`;
  field.value = verdictOf(origin, id)?.note ?? '';
  const label = el('label', 'field-label', t.verdictNoteLabel);
  label.htmlFor = field.id;
  const buttons = el('div', 'actions verdict-buttons');
  const status = el('p', 'note-quiet verdict-status');
  status.setAttribute('aria-live', 'polite');
  let busy = false;

  const choose = (verdict: Verdict): void => {
    if (busy) return;
    busy = true;
    void give(verdict, field.value).then((done) => {
      busy = false;
      if (done.ok) onDone(t.verdictSaved, true);
      else status.textContent = storeText(done.error.code);
    });
  };
  for (const verdict of ['good', 'okay', 'not-for-me'] as const) {
    const button = el('button', `btn verdict-button verdict-${verdict}`, verdictLabel(verdict));
    button.type = 'button';
    button.addEventListener('click', () => choose(verdict));
    buttons.append(button);
  }
  const skip = el('button', 'btn quiet verdict-skip', t.verdictSkip);
  skip.type = 'button';
  skip.addEventListener('click', () => onDone(undefined, false));
  buttons.append(skip);

  box.append(heading, label, field, buttons, status);
  return box;
};

/**
 * The prompt for the end of cooking: once a verdict is kept it is replaced by the sentence
 * ("Kept."); skipped, it goes away. Nothing is written by skipping.
 */
export const endVerdict = (origin: FavouriteOrigin, id: string): HTMLElement => {
  const host = el('div', 'verdict-end');
  host.append(
    verdictPrompt(origin, id, (text) => {
      host.replaceChildren(...(text === undefined ? [] : [el('p', 'note-quiet', text)]));
    }),
  );
  return host;
};

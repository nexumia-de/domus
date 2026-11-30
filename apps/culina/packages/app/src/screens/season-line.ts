// The quiet line of a dish page "In season now: Asparagus, Peas", with the words that say whose
// judgement it is and for which region (docs/season-table.md). Nothing is drawn for a dish with no
// produce in season: there is no "out of season".
import { el } from '../shell/el';
import { strings } from '../strings';

const t = strings.classics;

/** The line for the names of the produce in season; undefined when there is none. */
export const seasonLine = (names: readonly string[]): HTMLElement | undefined => {
  if (names.length === 0) return undefined;
  const line = el('p', 'season-line');
  line.append(
    el('span', 'season-now', t.seasonNow(names.join(', '))),
    ' ',
    el('span', 'note-quiet season-basis', t.seasonBasis),
  );
  return line;
};

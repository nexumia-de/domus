// The quiet lines above the list of "What I have" and "Cooking now": what the filter leaves out, and
// why the list has no ranking (the flavour data is loading, did not load, or knows nothing ticked).
import type { phaseWords } from '../../cooking/words';
import type { Offered } from '../../cooking/view';
import { el } from '../../shell/el';
import { strings } from '../../strings';

export interface ListState {
  words: ReturnType<typeof phaseWords>;
  /** "Without meat and fish" is on. */
  meatFree: boolean;
  offered: Offered;
  /** Something is ticked. */
  ticked: boolean;
  pairings: 'idle' | 'loading' | 'failed' | 'ready';
  /** The data or the kitchen table knows something ticked. */
  known: boolean;
}

const rankingNote = ({ words, ticked, pairings, known }: ListState): string | undefined => {
  if (!ticked) return undefined;
  if (pairings === 'failed') return strings.pairing.notLoaded;
  if (pairings !== 'ready') return strings.pairing.loading;
  return known ? undefined : words.panUnknown;
};

export const listNotes = (state: ListState): HTMLElement[] => {
  const { words, offered } = state;
  const filter = [
    words.filterOn,
    ...(offered.unknown > 0 ? [words.filterUnknown(offered.unknown)] : []),
    words.filterWhere,
  ].join(' ');
  const ranking = rankingNote(state);
  return [
    ...(state.meatFree ? [el('p', 'muted cooking-filter', filter)] : []),
    ...(ranking === undefined ? [] : [el('p', 'muted', ranking)]),
  ];
};

// Above the ingredients of a dish the cook gave "Good": the last note ("Last time: …") and one
// suggestion, "Next time, change one thing" (src/dishes/next-time.ts). Nothing for a dish without
// that verdict. A verdict given later shows on the next draw of the page.
import type { FavouriteOrigin } from '@culina/engine';
import type { LikeEntry } from '../browse/alike';
import type { DishEntry } from '../browse/entry';
import { nextTime } from '../dishes/next-time';
import { verdictOf } from '../notebook';
import { el } from '../shell/el';
import { strings } from '../strings';

const t = strings.dishes;

export const learnBlock = (
  origin: FavouriteOrigin,
  id: string,
  dish: LikeEntry,
  frame: boolean,
  swappable: boolean,
  entries: readonly DishEntry[],
): HTMLElement[] => {
  const given = verdictOf(origin, id);
  if (given === undefined || given.verdict !== 'good') return [];
  const out: HTMLElement[] = [];
  const note = given.note?.trim();
  if (note !== undefined && note !== '') out.push(el('p', 'last-note', t.lastNote(note)));
  const next = nextTime(dish, frame, swappable, entries);
  if (next === undefined) return out;
  const line = el('p', 'muted next-time');
  if (next.kind === 'like') {
    const a = el('a', 'next-time-link', next.entry.name);
    a.href = next.entry.href;
    line.append(`${t.nextTimeLike} `, a);
  } else line.textContent = next.kind === 'frame' ? t.nextTimeFrame : t.nextTimeSwap;
  out.push(line);
  return out;
};

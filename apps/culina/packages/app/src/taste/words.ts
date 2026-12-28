// "What it may still need" in words, for every shell: the short line of the closed fold and the
// sentence of each hint. Pure: the texts come in.
import type { Strings } from '../strings';
import type { TasteNeed, TasteView } from './view';

type Words = Strings['taste'];

/** The closed fold's quiet line: what nothing brings yet, "sour, salty, fresh", or "all in". */
export const needsSummary = (view: TasteView, t: Words): string =>
  view.needs.length === 0
    ? t.short.covered
    : view.needs.map((need) => t.short[need.effect]).join(', ');

/** One hint: "Flat or heavy? Add something sour: lime (goes with carrot) or vinegar." */
export const needText = (need: TasteNeed, t: Words): string => {
  const { ask, add } = t.words[need.effect];
  const offers = need.offers.map((o) => t.offer(o.name, o.with.join(', ')));
  const joined =
    offers.length < 2
      ? offers.join('')
      : `${offers.slice(0, -1).join(', ')} ${t.or} ${offers.at(-1)}`;
  return offers.length === 0 ? t.hintBare(ask, add) : t.hint(ask, add, joined);
};

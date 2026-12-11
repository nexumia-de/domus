// "What it may still need" in the dish editor, under the slots: for the ingredients the draft
// holds, which of sour, salty, savoury (umami) and fresh nothing brings, and for each a few
// ingredients that bring it and fit (docs/taste-effects.md). Text only: nothing here adds a slot.
// Presence only, as a pan has no amounts. The wording is a hint of this app, never "wrong"; a line
// names the foods whose basic tastes a panel measured, with the data's source and licence.
// Folded (Cooking now), the section is one line that names what nothing brings yet and opens with a tap
// (../fold.ts), so the search under it stays on the first screen of a phone.
import { currentDishFilter } from '../../browse/filter';
import { catalogueBelow } from '../../characters/below';
import { currentLang } from '../../classics/lang';
import { catalogueEntries, ingredientLabel, loadNames } from '../../classics/names';
import { getIngredient } from '../../notebook';
import { AFFINITIES } from '../../pairing/affinity';
import { loadPairings, type LoadedPairings } from '../../pairing/load';
import type { PairingLine } from '../../pairing/view';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import { knownWithoutMeatAndFish, tasteView } from '../../taste/view';
import { fold } from '../fold';

const t = strings.taste;

export interface TasteNeeds {
  element: HTMLElement;
  /** Draws the section again when the ingredients of the draft have changed. */
  refresh(): void;
}

export const tasteNeeds = (options: {
  /** The ingredients the draft holds now. */
  lines: () => readonly PairingLine[];
  load?: () => Promise<LoadedPairings | undefined>;
  /** Behind one line that names what nothing brings yet, closed until tapped. */
  folded?: boolean;
}): TasteNeeds => {
  const body = el('div', 'taste-needs-body');
  let element: HTMLElement;
  let setSummary: (text: string) => void = () => undefined;
  if (options.folded === true) {
    const folded = fold('taste-needs', t.heading, false);
    folded.body.append(body);
    element = folded.element;
    setSummary = folded.setChoices;
  } else {
    element = el('section', 'taste-needs');
    element.append(el('h2', undefined, t.heading), body);
  }
  let loaded: LoadedPairings | undefined;
  let state: 'idle' | 'loading' | 'failed' | 'ready' = 'idle';
  let drawnFor: string | undefined;

  const draw = (lines: readonly PairingLine[]): void => {
    if (lines.length === 0) {
      setSummary('');
      body.replaceChildren(el('p', 'muted taste-needs-empty', t.empty));
      return;
    }
    if (loaded === undefined) {
      setSummary(state === 'failed' ? t.short.notLoaded : t.short.loading);
      body.replaceChildren(el('p', 'muted', state === 'failed' ? t.notLoaded : t.loading));
      return;
    }
    const lang = currentLang();
    const lookup = (id: string) => getIngredient(id) ?? catalogueEntries().get(id);
    const names = {
      parentOf: (id: string) => lookup(id)?.parentId,
      nameOf: (id: string) => ingredientLabel(id, lang),
    };
    const meatFree = currentDishFilter().meatFree === true;
    const view = tasteView(
      lines,
      loaded,
      names,
      AFFINITIES,
      meatFree ? (id) => knownWithoutMeatAndFish(id, lookup, catalogueBelow) : undefined,
    );
    setSummary(
      view.needs.length === 0
        ? t.short.covered
        : view.needs.map((need) => t.short[need.effect]).join(', '),
    );
    const parts: HTMLElement[] = [];
    if (view.needs.length === 0) {
      parts.push(el('p', 'taste-needs-covered', t.covered));
    } else {
      const list = el('ul', 'taste-needs-list');
      for (const need of view.needs) {
        const { none, when } = t.words[need.effect];
        const offers = need.offers.map((o) => t.offer(o.name, o.with.join(', ')));
        const joined =
          offers.length < 2
            ? offers.join('')
            : `${offers.slice(0, -1).join(', ')} ${t.or} ${offers.at(-1)}`;
        const item = el(
          'li',
          'taste-need',
          offers.length === 0 ? t.hintBare(none) : t.hint(none, when, joined),
        );
        item.dataset['effect'] = need.effect;
        list.append(item);
      }
      parts.push(list);
    }
    if (view.unknown.length > 0)
      parts.push(el('p', 'muted taste-needs-unknown', t.unknown(view.unknown.join(', '))));
    if (meatFree) parts.push(el('p', 'muted taste-needs-filter', `${t.filter} ${t.filterLeftOut}`));
    if (view.measured.length > 0)
      parts.push(el('p', 'muted taste-needs-measured', t.measured(view.measured.join(', '))));
    const basis = view.measured.length > 0 ? t.basisRest : t.basis;
    parts.push(el('p', 'muted taste-needs-basis', `${basis} ${t.presence}`));
    body.replaceChildren(...parts);
  };

  const refresh = (): void => {
    const lines = options.lines();
    if (lines.length > 0 && state === 'idle') {
      state = 'loading';
      // The catalogue as well: without its groups and names the hints would count the pan wrong
      // and name raw ids, and nothing draws them again when it comes in later.
      void Promise.all([(options.load ?? loadPairings)(), loadNames()]).then(([result]) => {
        loaded = result;
        state = result === undefined ? 'failed' : 'ready';
        drawnFor = undefined;
        refresh();
      });
    }
    const key = `${state}|${currentLang()}|${catalogueEntries().size}|${currentDishFilter().meatFree === true}|${lines
      .map((l) => `${l.ingredient}=${l.name}`)
      .join('|')}`;
    if (key === drawnFor) return;
    drawnFor = key;
    draw(lines);
  };

  return { element, refresh };
};

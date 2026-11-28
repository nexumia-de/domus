// The staples on the Stock screen: the list of what was set up as always there, by name, with the
// way to change it; and the quiet one-time offer on Cook until they are set up or declined.
import { listStock } from '../../notebook';
import { browserStore, STAPLES_OFFER_KEY } from '../../prefs';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { stockLookup } from './lookup';
import { isBareStaple, stapleIds } from '../../stock/staples';
import { strings } from '../../strings';

const t = strings.stock;

/** The section with the staples by name; always drawn, so that the way to set them up is there. */
export const staplesSection = (): HTMLElement => {
  const section = el('section', 'stock-staples');
  section.setAttribute('aria-labelledby', 'stock-staples-heading');
  const heading = el('h2', undefined, t.staplesHeading);
  heading.id = 'stock-staples-heading';
  const change = el('a', 'btn quiet stock-staples-edit', t.staplesEdit);
  change.href = hashFor('stock', undefined, 'staples');
  section.append(heading);
  const staples = listStock().filter(isBareStaple);
  if (staples.length === 0) section.append(el('p', 'note-quiet', t.staplesNone));
  else {
    const list = el('ul', 'rows stock-staples-rows');
    list.setAttribute('aria-label', t.staplesListLabel);
    const named = staples
      .map((i) => ({ id: i.id, name: stockLookup.name(i.ref) ?? t.gone }))
      .sort((a, b) => a.name.localeCompare(b.name));
    list.append(
      ...named.map((n) => {
        const item = el('li');
        const link = el('a', 'stock-staple', n.name);
        link.href = hashFor('stock', n.id, 'edit');
        item.append(link);
        return item;
      }),
    );
    section.append(list);
  }
  section.append(change);
  return section;
};

const offered = (): boolean => {
  try {
    return browserStore()?.getItem(STAPLES_OFFER_KEY) !== null;
  } catch {
    return true;
  }
};

/** The offer on Cook's first visit; undefined once set up, declined or the staples exist. */
export const staplesOffer = (): HTMLElement | undefined => {
  if (offered() || stapleIds(listStock()).length > 0) return undefined;
  const box = el('section', 'staples-offer');
  const go = el('a', 'btn primary', t.staplesOfferGo);
  go.href = hashFor('stock', undefined, 'staples');
  const later = el('button', 'btn quiet', t.staplesOfferLater);
  later.type = 'button';
  later.addEventListener('click', () => {
    try {
      browserStore()?.setItem(STAPLES_OFFER_KEY, 'later');
    } catch {
      // The offer then comes again on the next visit.
    }
    box.remove();
  });
  box.append(el('p', 'note-quiet', t.staplesOfferText), go, later);
  return box;
};

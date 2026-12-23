// The staples on the Stock screen: the list of what was set up as always there, by name, with the
// way to change it; and the quiet one-time offer on Today until they are set up or declined.
import {
  bringStapleBack,
  listGoneStaples,
  listStock,
  markGone,
  restoreStock,
  type GoneStaple,
} from '../../notebook';
import { staplesSetUp } from '../../dishes/without-shopping';
import { browserStore, STAPLES_OFFER_KEY } from '../../prefs';
import { icon } from '../../icons/icons';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { showToast } from '../../shell/toast';
import { storeText } from '../editor/store-text';
import { ChunkProblem, loadChunk } from '../hand-over/chunk';
import { stockLookup } from './lookup';
import { isBareStaple } from '../../stock/staples';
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
  const gone = listGoneStaples();
  if (staples.length === 0 && gone.length === 0)
    section.append(el('p', 'note-quiet', t.staplesNone));
  else {
    const list = el('ul', 'stock-staples-rows');
    list.setAttribute('aria-label', t.staplesListLabel);
    const named = staples
      .map((i) => ({ id: i.id, ref: i.ref, name: stockLookup.name(i.ref) ?? t.gone }))
      .sort((a, b) => a.name.localeCompare(b.name));
    list.append(
      ...named.map((n) => {
        const item = el('li', 'stock-staple-chip');
        const link = el('a', 'stock-staple', n.name);
        link.href = hashFor('stock', n.id, 'edit');
        const out = el('button', 'stock-staple-action', t.staplesGoneButton);
        out.type = 'button';
        out.setAttribute('aria-label', t.staplesGoneLabel(n.name));
        out.addEventListener('click', () => void goneWithUndo(n.ref, n.name, out));
        item.append(link, out);
        return item;
      }),
      ...gone
        .map((g) => ({ g, name: stockLookup.name(g.ref) ?? t.gone }))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(({ g, name }) => goneChip(g, name)),
    );
    section.append(list);
  }
  section.append(change);
  return section;
};

/** The tap on "It's gone": on the list and out, one toast and one Undo for both. */
const goneWithUndo = async (
  ref: GoneStaple['ref'],
  name: string,
  button: HTMLButtonElement,
): Promise<void> => {
  button.disabled = true;
  // The list's rules are in the hand-over module, loaded when the first staple goes.
  const chunk = await loadChunk().then(
    (loaded) => loaded,
    (e: unknown) => {
      button.disabled = false;
      showToast(e instanceof ChunkProblem ? e.text : strings.handOver.loadProblem);
    },
  );
  if (chunk === undefined) return;
  const done = await markGone(ref, chunk.goneListing);
  if (!done.ok) {
    button.disabled = false;
    showToast(storeText(done.error.code));
    return;
  }
  const { undo } = done;
  showToast(t.staplesOnList(name), {
    label: t.undo,
    run() {
      void undo().then((back) =>
        showToast(back.ok ? t.restored(name) : storeText(back.error.code)),
      );
    },
  });
};

/** A staple that is out: said by name and "gone, on the list", with the way back by hand. */
const goneChip = (staple: GoneStaple, name: string): HTMLElement => {
  const item = el('li', 'stock-staple-chip is-gone');
  const text = el('span', 'stock-staple');
  text.append(
    name,
    el(
      'span',
      'entry-meta stock-staple-state',
      staple.onList ? t.staplesGoneOnList : t.staplesGoneOnly,
    ),
  );
  const back = el('button', 'stock-staple-action', t.staplesThereAgain);
  back.type = 'button';
  back.setAttribute('aria-label', t.staplesThereAgainLabel(name));
  back.addEventListener('click', () => {
    back.disabled = true;
    void bringStapleBack(staple.ref).then((done) => {
      if (!done.ok) {
        back.disabled = false;
        return showToast(storeText(done.error.code));
      }
      const removed = done.removed;
      showToast(t.staplesBackAgain(name), {
        label: t.undo,
        run() {
          void restoreStock(removed).then((undone) =>
            showToast(undone.ok ? t.staplesGoneAgain(name) : storeText(undone.error.code)),
          );
        },
      });
    });
  });
  item.append(text, back);
  return item;
};

const offered = (): boolean => {
  try {
    return browserStore()?.getItem(STAPLES_OFFER_KEY) !== null;
  } catch {
    return true;
  }
};

/**
 * The offer on the first visit of Today, one line: the way to set the staples up and a cross that puts
 * it away ("Not now", kept, so it does not come again). Undefined once set up, declined or the
 * staples exist.
 */
export const staplesOffer = (): HTMLElement | undefined => {
  if (offered() || staplesSetUp()) return undefined;
  const box = el('section', 'staples-offer');
  box.setAttribute('aria-label', t.staplesOfferGo);
  const go = el('a', 'btn quiet staples-offer-go', t.staplesOfferGo);
  go.href = hashFor('stock', undefined, 'staples');
  const later = el('button', 'btn quiet icon-btn staples-offer-later');
  later.type = 'button';
  later.setAttribute('aria-label', t.staplesOfferLater);
  later.title = t.staplesOfferLater;
  later.append(icon('close'));
  later.addEventListener('click', () => {
    try {
      browserStore()?.setItem(STAPLES_OFFER_KEY, 'later');
    } catch {
      // The offer then comes again on the next visit.
    }
    box.remove();
  });
  box.append(go, later);
  return box;
};

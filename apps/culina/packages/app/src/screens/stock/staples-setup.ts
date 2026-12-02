// "Your staples", #/stock/staples: set up once what is always there. The app's preselection starts
// ticked (the ones already set up on a later visit); the cook unticks what is not there and adds
// others from the catalogue. Saving writes each ticked entry as a stock item that is there and
// always there, nothing else: no amount, no date. One Undo takes the whole save back.
import { adoptEntry } from '../../catalogue/adopt';
import { loadCatalogue } from '../../catalogue/load';
import {
  listGoneStaples,
  listStock,
  restoreStock,
  saveStockItem,
  stockName,
  stockOf,
  tick,
  untick,
} from '../../notebook';
import { browserStore, STAPLES_OFFER_KEY } from '../../prefs';
import { hashFor } from '../../router';
import { appLang } from '../../shared/locale';
import { displayName } from '../../shared/names';
import { el } from '../../shell/el';
import { showToast } from '../../shell/toast';
import { initialStaples, isBareStaple, listedStaples, stapleIds } from '../../stock/staples';
import type { IngredientRecord } from '../../records';
import { strings } from '../../strings';
import { catalogueSection } from '../editor/catalogue-section';
import { storeText } from '../editor/store-text';
import { nextId } from '../fields';

const t = strings.stock;

type Undo = () => Promise<unknown>;

/** Writes the difference between the saved staples and the ticked ones; the undo steps come back. */
const apply = async (
  chosen: ReadonlySet<string>,
  byId: ReadonlyMap<string, IngredientRecord>,
): Promise<{ undo: Undo[] } | { error: string }> => {
  const undo: Undo[] = [];
  const before = new Set([...stapleIds(listStock()), ...listGoneStaples().map((g) => g.id)]);
  for (const id of before) {
    if (chosen.has(id)) continue;
    const ref = { kind: 'ingredient' as const, id };
    const items = stockOf(ref);
    if (items.every(isBareStaple)) {
      const done = await untick(ref);
      if (!done.ok) return { error: storeText(done.error.code) };
      const removed = done.removed;
      undo.push(() => restoreStock(removed));
      continue;
    }
    // Something was entered for it (an amount, a date): it stays, only "always there" goes.
    for (const item of items.filter((i) => i.always === true)) {
      const plain = { ...item };
      delete plain.always;
      const done = await saveStockItem(plain);
      if (!done.ok) return { error: storeText(done.error.code) };
      undo.push(() => saveStockItem(item));
    }
  }
  for (const id of chosen) {
    if (before.has(id)) continue;
    const ref = { kind: 'ingredient' as const, id };
    const entry = byId.get(id);
    if (entry !== undefined && stockOf(ref).length === 0) {
      const adopted = await adoptEntry(entry, byId);
      if (!adopted.ok) return { error: storeText(adopted.error.code) };
    }
    const [there] = stockOf(ref);
    if (there !== undefined) {
      const done = await saveStockItem({ ...there, always: true });
      if (!done.ok) return { error: storeText(done.error.code) };
      undo.push(() => saveStockItem(there));
    } else {
      const done = await tick(ref, true);
      if (!done.ok) return { error: storeText(done.error.code) };
      undo.push(() => untick(ref));
    }
  }
  return { undo };
};

export const staplesScreen = (): HTMLElement => {
  const section = el('section', 'screen staples-screen');
  const back = el('a', 'back-link', t.staplesBack);
  back.href = hashFor('stock');
  section.append(
    back,
    el('h1', undefined, t.staplesTitle),
    el('p', 'note-quiet', t.staplesIntro),
    el('p', 'note-quiet', t.staplesJudgement),
  );

  const out = listGoneStaples().map((g) => g.id);
  const chosen = new Set(initialStaples(listStock(), out));
  const offered = listedStaples(listStock(), out);
  let byId = new Map<string, IngredientRecord>();
  const list = el('ul', 'rows stock-picks staples-list');
  list.setAttribute('aria-label', t.staplesListLabel);

  const nameOf = (id: string): string => {
    const entry = byId.get(id);
    return entry !== undefined
      ? displayName(entry, appLang)
      : (stockName({ ref: { kind: 'ingredient', id } }) ?? id);
  };
  const draw = (): void => {
    // Until the catalogue is read, only what the notebook can name: never an id.
    list.replaceChildren(
      ...offered
        .filter((id) => nameOf(id) !== id)
        .map((id) => {
          const item = el('li', 'stock-pick');
          const ticked = chosen.has(id);
          const box = el('button', 'entry-row row-link picker-choice stock-tick');
          box.type = 'button';
          box.setAttribute('role', 'checkbox');
          box.setAttribute('aria-checked', String(ticked));
          const mark = el('span', 'stock-mark', ticked ? '✓' : '');
          mark.setAttribute('aria-hidden', 'true');
          box.append(mark, el('span', 'entry-name', nameOf(id)));
          box.addEventListener('click', () => {
            if (chosen.has(id)) chosen.delete(id);
            else chosen.add(id);
            draw();
            list.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
          });
          box.dataset.id = id;
          item.append(box);
          return item;
        }),
    );
  };

  const search = el('input', 'field');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.id = nextId('staples-search');
  const label = el('label', 'field-label', t.staplesSearchLabel);
  label.htmlFor = search.id;
  const wrap = el('div', 'field-wrap');
  wrap.append(label, search);
  const catalogue = catalogueSection(
    () => search.value,
    (ref) => {
      if (!offered.includes(ref.id)) offered.push(ref.id);
      chosen.add(ref.id);
      draw();
      catalogue.update();
    },
  );
  search.addEventListener('input', () => catalogue.update());

  const save = el('button', 'btn primary staples-save', t.staplesSave);
  save.type = 'button';
  save.disabled = true;
  save.addEventListener('click', () => {
    save.disabled = true;
    void apply(chosen, byId).then((done) => {
      if ('error' in done) {
        save.disabled = false;
        return showToast(done.error);
      }
      try {
        browserStore()?.setItem(STAPLES_OFFER_KEY, 'done');
      } catch {
        // The offer on Cook then comes again; nothing else depends on it.
      }
      location.hash = hashFor('stock');
      showToast(t.staplesSaved, {
        label: t.undo,
        run: () => void Promise.all(done.undo.map((step) => step())),
      });
    });
  });

  section.append(list, save, el('h2', 'picker-heading', t.staplesAddHeading), wrap, catalogue.node);
  draw();
  void loadCatalogue().then((loaded) => {
    byId = new Map((loaded ?? []).map((e) => [e.id, e]));
    // An entry neither the catalogue nor the notebook knows is not offered, nor written: the stock
    // could not show it (the catalogue did not load).
    for (const id of [...offered]) {
      if (byId.has(id) || nameOf(id) !== id) continue;
      offered.splice(offered.indexOf(id), 1);
      chosen.delete(id);
    }
    draw();
    save.disabled = false;
  });
  return section;
};

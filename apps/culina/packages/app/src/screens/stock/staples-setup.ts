// "Your staples", #/stock/staples: set up once what is always there. The app's preselection starts
// ticked (the ones already set up on a later visit); the cook unticks what is not there and adds
// others from the notebook or the catalogue. Saving writes each ticked entry as a stock item that is there and
// always there, nothing else: no amount, no date. One Undo takes the whole save back.
import { loadCatalogue } from '../../catalogue/load';
import { listGoneStaples, listStock, stockName } from '../../notebook';
import { browserStore, STAPLES_OFFER_KEY } from '../../prefs';
import { hashFor } from '../../router';
import { appLang } from '../../shared/locale';
import { displayName } from '../../shared/names';
import { el } from '../../shell/el';
import { showToast } from '../../shell/toast';
import { initialStaples, listedStaples } from '../../stock/staples';
import type { IngredientRecord } from '../../records';
import { strings } from '../../strings';
import { catalogueSection } from '../editor/catalogue-section';
import { storeText } from '../editor/store-text';
import { nextId } from '../fields';
import { pageHead } from '../../shell/page-head';
import { staplesNotebook } from './staples-notebook';
import { saveStaples } from './staples-save';
import { sayFailedUndo } from './undo-failed';

const t = strings.stock;

export const staplesScreen = (): HTMLElement => {
  const section = el('section', 'screen staples-screen');
  pageHead({ title: t.staplesTitle, back: { label: t.staplesBack, href: hashFor('stock') } });
  section.append(el('p', 'note-quiet', t.staplesIntro), el('p', 'note-quiet', t.staplesJudgement));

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
  const add = (id: string): void => {
    if (!offered.includes(id)) offered.push(id);
    chosen.add(id);
    draw();
    drawFound();
  };
  const catalogue = catalogueSection(
    () => search.value,
    (ref) => add(ref.id),
    () => notebook.update(),
  );
  const notebook = staplesNotebook(
    () => search.value,
    (id) => offered.includes(id),
    add,
    (id) => catalogue.shipped(id),
  );
  // A pick from the catalogue copies its parents too: both sections change.
  const drawFound = (): void => {
    notebook.update();
    catalogue.update();
  };
  search.addEventListener('input', drawFound);

  const save = el('button', 'btn primary staples-save', t.staplesSave);
  save.type = 'button';
  save.disabled = true;
  save.addEventListener('click', () => {
    save.disabled = true;
    void saveStaples(chosen, byId).then((done) => {
      if (!done.ok) {
        save.disabled = false;
        return showToast(storeText(done.error.code));
      }
      try {
        browserStore()?.setItem(STAPLES_OFFER_KEY, 'done');
      } catch {
        // The offer on Today then comes again; nothing else depends on it.
      }
      location.hash = hashFor('stock');
      showToast(t.staplesSaved, {
        label: t.undo,
        run: () => void done.undo().then(sayFailedUndo),
      });
    });
  });

  section.append(
    list,
    save,
    el('h2', 'picker-heading', t.staplesAddHeading),
    wrap,
    notebook.node,
    catalogue.node,
  );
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

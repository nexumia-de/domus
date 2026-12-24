// Quick entry, #/stock/add: a list to tick from, the notebook's ingredients and components first,
// the catalogue by search below (the picker's catalogue section, which copies an entry and its
// parent chain into the notebook). Many ticks in a row; each is saved at once. A tick says only
// that the thing is there; "Always there" is a choice per item.
import type { ComponentRef } from '@culina/engine';
import {
  listComponents,
  listIngredients,
  restoreStock,
  saveStockItem,
  stockName,
  stockOf,
  subscribe,
  tick,
  untick,
} from '../../notebook';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { showToast } from '../../shell/toast';
import type { FoundItem } from '../../shared/notebook-search';
import { candidates, type Candidate } from '../../stock/candidates';
import { strings } from '../../strings';
import { nextId } from '../fields';
import { altName, catalogueSection } from '../editor/catalogue-section';
import { storeText } from '../editor/store-text';
import { pageHead } from '../../shell/page-head';
import { sayFailedUndo } from './undo-failed';

const t = strings.stock;

const toggleAlways = async (ref: ComponentRef): Promise<void> => {
  const [item] = stockOf(ref);
  if (item === undefined) return;
  const next = { ...item };
  if (item.always === true) delete next.always;
  else next.always = true;
  const done = await saveStockItem(next);
  if (!done.ok) showToast(storeText(done.error.code));
};

export const stockAddScreen = (): HTMLElement => {
  const section = el('section', 'screen stock-add');
  pageHead({ title: t.addTitle, back: { label: t.back, href: hashFor('stock') } });

  const search = el('input', 'field');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.id = nextId('stock-search');
  const label = el('label', 'field-label', t.searchLabel);
  label.htmlFor = search.id;
  const wrap = el('div', 'field-wrap');
  wrap.append(label, search);
  const list = el('ul', 'rows stock-picks');
  const quiet = el('p', 'picker-empty');
  const catalogue = catalogueSection(
    () => search.value,
    (ref) =>
      void tick(ref).then((done) => {
        if (!done.ok) return showToast(storeText(done.error.code));
        const { undo } = done;
        showToast(
          t.ticked(stockName({ ref }) ?? ''),
          // There already, put in on another device: the pick wrote nothing to take back.
          undo && { label: t.undo, run: () => void restoreStock(undo).then(sayFailedUndo) },
        );
      }),
    // The section has drawn itself; the rows above stay, with their focus and a tap, unless a name
    // of today finds more.
    () => {
      const found = find();
      if (signature(found) !== drawn) drawOwn(found);
    },
  );
  const find = (): FoundItem<Candidate>[] =>
    candidates(listIngredients(), listComponents(), search.value, (id) => catalogue.shipped(id));
  const signature = (found: readonly FoundItem<Candidate>[]): string =>
    JSON.stringify(found.map((c) => [c.ref, c.through]));
  let drawn: string | undefined;

  const pick = (c: FoundItem<Candidate>): HTMLElement => {
    const item = el('li', 'stock-pick');
    const there = stockOf(c.ref);
    const ticked = there.length > 0;
    const box = el('button', 'entry-row row-link picker-choice stock-tick');
    box.type = 'button';
    box.setAttribute('role', 'checkbox');
    box.setAttribute('aria-checked', String(ticked));
    const mark = el('span', 'stock-mark', ticked ? '✓' : '');
    mark.setAttribute('aria-hidden', 'true');
    const names = el('span', 'stock-names');
    names.append(el('span', 'entry-name', c.name));
    if (c.through !== undefined) names.append(altName(c.through.name, c.through.lang));
    box.append(mark, names);
    if (c.ref.kind === 'component') box.append(el('span', 'entry-meta', t.component));
    box.addEventListener('click', () => {
      if (ticked) {
        void untick(c.ref).then((done) => {
          if (!done.ok) return showToast(storeText(done.error.code));
          showToast(t.unticked(c.name), {
            label: t.undo,
            run: () => void restoreStock(done.removed).then(sayFailedUndo),
          });
        });
      } else void tick(c.ref);
    });
    item.append(box);
    if (ticked) {
      const always = el('button', 'btn quiet stock-always', t.alwaysOn);
      always.type = 'button';
      always.setAttribute('aria-pressed', String(there.some((s) => s.always === true)));
      always.setAttribute('aria-label', t.alwaysLabel(c.name));
      always.addEventListener('click', () => void toggleAlways(c.ref));
      item.append(always);
    }
    return item;
  };

  const drawOwn = (shown: readonly FoundItem<Candidate>[]): void => {
    drawn = signature(shown);
    list.replaceChildren(...shown.map(pick));
    quiet.textContent = '';
    list.hidden = shown.length === 0;
    if (shown.length === 0) {
      const own = listIngredients().length + listComponents().length;
      quiet.textContent = own === 0 ? t.yourEmpty : t.yourNone;
    }
  };
  // Every change of the stock comes here: a tick changes a row, not what is found.
  const draw = (): void => {
    drawOwn(find());
    catalogue.update();
  };

  search.addEventListener('input', draw);
  const stop = subscribe(() => (section.isConnected ? draw() : stop()));
  section.append(
    wrap,
    el('p', 'note-quiet', t.searchHint),
    el('h2', 'picker-heading', t.yourHeading),
    list,
    quiet,
    catalogue.node,
  );
  draw();
  return section;
};

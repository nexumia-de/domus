// "Cooking now", #/cook/now (issue 19): tick what is in the pan, see every ingredient of the
// catalogue and the notebook ranked by how well it fits, in bands with the reason. Nothing ticked
// is written to the stock: the pan is a draft in the drafts store, not a dish (docs/behaviour.md).
// The ranking is `fitView` (src/pairing/view.ts); the search, the filter "Without meat and fish"
// and the pages are src/cooking/view.ts; when to add is the add-stage table (src/stage/view.ts), what
// the pan may still need the dish editor's section (../editor/taste-needs.ts); no arithmetic here.
import { inStageOrder } from '@culina/engine';
import { adoptEntry } from '../../catalogue/adopt';
import { catalogueBelow } from '../../characters/below';
import { catalogueEntries, ingredientLabel, loadNames } from '../../classics/names';
import {
  PAN_KEY,
  panDraft,
  readPan,
  withAdded,
  withoutId,
  withRestored,
  withUndone,
} from '../../cooking/pan';
import { slotsFromPan } from '../../cooking/slots';
import {
  PAGE,
  offeredIngredients,
  onePerEntity,
  onePerFamily,
  rankPan,
  searchRows,
  type Offered,
  type Ranking,
} from '../../cooking/view';
import { currentDishFilter } from '../../browse/filter';
import { setDishPrefill } from '../../editor/prefill';
import {
  dropDraft,
  getIngredient,
  keepDraft,
  listIngredients,
  loadDraft,
  storeProblem,
} from '../../notebook';
import { AFFINITIES } from '../../pairing/affinity';
import { loadPairings, type LoadedPairings } from '../../pairing/load';
import type { PairingNames } from '../../pairing/view';
import type { IngredientRecord } from '../../records';
import { hashFor } from '../../router';
import { appLang } from '../../shared/locale';
import { el } from '../../shell/el';
import { becomeNow } from './can-become';
import { pageHead } from '../../shell/page-head';
import { showToast } from '../../shell/toast';
import { ADD_STAGE_TABLE } from '../../stage/table';
import { stageText } from '../../stage/view';
import { strings } from '../../strings';
import { storeText } from '../editor/store-text';
import { tasteNeeds } from '../editor/taste-needs';
import { nextId } from '../fields';
import { panSection } from './cooking-pan';
import { SECTION_MORE, SECTION_ROWS, SECTIONS, rowNodes, type Section } from './cooking-rows';

const t = strings.cooking;

const freshShown = (): Record<Section, number> =>
  Object.fromEntries(SECTIONS.map((section) => [section, SECTION_ROWS])) as Record<Section, number>;

export const cookingNowScreen = (): HTMLElement => {
  const section = el('section', 'screen cooking-now');
  pageHead({ title: t.title, back: { label: strings.cook.backToCook, href: hashFor('cook') } });
  const problem = storeProblem();
  if (problem !== undefined) {
    section.append(el('p', 'note-quiet', storeText(problem)));
    return section;
  }
  section.append(el('p', 'muted', t.intro));

  const meatFree = currentDishFilter().meatFree === true;
  let ids: string[] = [];
  let catalogue: ReadonlyMap<string, IngredientRecord> = catalogueEntries();
  let loaded: LoadedPairings | undefined;
  let pairState: 'idle' | 'loading' | 'failed' | 'ready' = 'idle';
  let offered: Offered = { records: [], meatOrFish: 0, unknown: 0 };
  let ranking: Ranking = { known: false, rows: [] };
  let query = '';
  let count = PAGE;
  let shown = freshShown();
  let started = false;

  const recordOf = (id: string): IngredientRecord | undefined =>
    getIngredient(id) ?? catalogue.get(id);
  const names: PairingNames = {
    parentOf: (id) => recordOf(id)?.parentId,
    nameOf: (id) => ingredientLabel(id, appLang),
  };
  // What the pan holds that something can name: an id nothing knows is never shown.
  const panLines = (): { ingredient: string; name: string }[] =>
    ids
      .filter((id) => recordOf(id) !== undefined)
      .map((id) => ({ ingredient: id, name: names.nameOf(id) }));

  const pan = panSection({
    onRemove: (id) => remove(id),
    onStartOver: () => startOver(),
    onSave: () => void save(),
  });
  const search = el('input', 'field');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.id = nextId('cooking-search');
  const searchLabel = el('label', 'field-label', t.searchLabel);
  searchLabel.htmlFor = search.id;
  const searchWrap = el('div', 'field-wrap');
  searchWrap.append(searchLabel, search);
  const results = el('div', 'cooking-results');
  const footer = el('div', 'cooking-basis');
  footer.append(
    el('p', 'muted', t.basis),
    el('p', 'muted', strings.pairing.limits),
    el('p', 'muted', `${strings.pairing.source} ${strings.pairing.links}`),
    el('p', 'muted', strings.stages.basis),
  );
  const needs = tasteNeeds({ lines: () => panLines(), folded: true });
  const stageOf = (id: string) => stageText(id, names.parentOf, strings.stages, appLang);

  const prepare = (): void => {
    const records = new Map<string, IngredientRecord>(catalogue);
    for (const record of listIngredients()) records.set(record.id, record);
    offered = offeredIngredients(
      [...records.values()],
      meatFree,
      recordOf,
      catalogueBelow,
      appLang,
    );
  };

  // "This can become": the dishes that use what is in the pan, the first block of the result.
  const becomeBlock = (): HTMLElement[] => {
    const dishes = becomeNow(panLines().map((l) => l.ingredient));
    if (dishes.length === 0) return [];
    const list = el('ul', 'rows cooking-become-list');
    list.setAttribute('aria-label', strings.cook.becomeHeading);
    for (const { entry } of dishes) {
      const item = el('li');
      const a = el('a', 'entry-row row-link become-row');
      a.href = entry.href;
      a.append(el('span', 'entry-name', entry.name));
      item.append(a);
      list.append(item);
    }
    return [el('h2', 'cooking-become-heading', strings.cook.becomeHeading), list];
  };

  const drawResults = (): void => {
    const lines = panLines();
    const notes: HTMLElement[] = [];
    if (meatFree) {
      const text = [
        t.filterOn,
        ...(offered.unknown > 0 ? [t.filterUnknown(offered.unknown)] : []),
        t.filterWhere,
      ].join(' ');
      notes.push(el('p', 'muted cooking-filter', text));
    }
    if (lines.length === 0) notes.push(el('p', 'muted', t.listEmptyPan));
    else if (pairState === 'failed') notes.push(el('p', 'muted', strings.pairing.notLoaded));
    else if (pairState !== 'ready') notes.push(el('p', 'muted', strings.pairing.loading));
    else if (!ranking.known) notes.push(el('p', 'muted', t.panUnknown));
    const searching = query.trim() !== '';
    const rows = searching
      ? searchRows(ranking.rows, recordOf, query, appLang)
      : ranking.known
        ? onePerEntity(
            onePerFamily(ranking.rows, names.parentOf),
            loaded,
            names.parentOf,
            (id) => !catalogue.has(id),
          )
        : ranking.rows;
    const grouped = !searching && ranking.known && rows.length < ranking.rows.length;
    const nodes: HTMLElement[] = [
      ...notes,
      ...rowNodes(rows, count, ranking.known, {
        onAdd: add,
        stageOf,
        shown,
        onMore: (section) => {
          shown = { ...shown, [section]: shown[section] + SECTION_MORE };
          drawResults();
        },
      }),
    ];
    if (rows.length === 0 && query.trim() !== '' && started)
      nodes.push(el('p', 'muted cooking-none', t.noMatch));
    if (!ranking.known && rows.length > count) {
      const more = el(
        'button',
        'btn quiet cooking-more',
        t.more(Math.min(PAGE, rows.length - count)),
      );
      more.type = 'button';
      more.addEventListener('click', () => {
        count += PAGE;
        drawResults();
      });
      nodes.push(more);
    }
    if (grouped) nodes.push(el('p', 'muted cooking-grouped', t.grouped));
    results.replaceChildren(
      ...becomeBlock(),
      el('h2', 'cooking-list-heading', t.listHeading),
      ...nodes,
      needs.element,
    );
  };

  const redraw = (): void => {
    ranking = rankPan(panLines(), offered.records, loaded, names, AFFINITIES);
    const lines = panLines();
    pan.draw(
      inStageOrder(
        lines.map((line) => line.ingredient),
        ADD_STAGE_TABLE,
        names.parentOf,
      ).map((id) => ({ id, name: names.nameOf(id) })),
    );
    needs.element.hidden = lines.length === 0;
    needs.refresh();
    drawResults();
  };

  const ensurePairings = (): void => {
    if (pairState !== 'idle' || ids.length === 0) return;
    pairState = 'loading';
    void loadPairings().then((result) => {
      loaded = result;
      pairState = result === undefined ? 'failed' : 'ready';
      redraw();
    });
  };

  const keep = (): void =>
    void (ids.length === 0 ? dropDraft(PAN_KEY) : keepDraft(PAN_KEY, panDraft(ids)));
  const change = (next: string[]): void => {
    ids = next;
    keep();
    ensurePairings();
    redraw();
  };

  function add(id: string): void {
    change(withAdded(ids, id));
    pan.focusHeading();
  }
  function remove(id: string): void {
    const index = ids.indexOf(id);
    const name = names.nameOf(id);
    change(withoutId(ids, id));
    showToast(t.removed(name), {
      label: t.undo,
      run: () => change(withRestored(ids, id, index)),
    });
  }
  function startOver(): void {
    const before = ids;
    change([]);
    showToast(t.startedOver, { label: t.undo, run: () => change(withUndone(before, ids)) });
  }
  // A second tap while the first is still copying does nothing: it would copy the same entries again.
  let saving = false;
  async function save(): Promise<void> {
    if (saving) return;
    saving = true;
    try {
      await adoptAndOpen();
    } finally {
      saving = false;
    }
  }
  /** Copies the pan's catalogue ingredients into the notebook, then opens a new dish with one slot each. */
  async function adoptAndOpen(): Promise<void> {
    for (const line of panLines()) {
      const entry = catalogue.get(line.ingredient);
      if (getIngredient(line.ingredient) !== undefined || entry === undefined) continue;
      const done = await adoptEntry(entry, catalogue);
      if (!done.ok) return showToast(`${t.saveProblem} ${storeText(done.error.code)}`);
    }
    setDishPrefill({ slots: slotsFromPan(panLines().map((line) => line.ingredient)) });
    window.location.hash = hashFor('dishes', undefined, 'new');
  }

  search.addEventListener('input', () => {
    query = search.value;
    count = PAGE;
    shown = freshShown();
    drawResults();
  });
  section.append(pan.node, searchWrap, results, footer);

  // Nothing is drawn before the pan and the names are there: a chip never shows an id.
  pan.node.hidden = true;
  results.hidden = true;
  void Promise.all([loadDraft(PAN_KEY), loadNames()]).then(([draft, entries]) => {
    catalogue = entries;
    ids = readPan(draft);
    started = true;
    pan.node.hidden = false;
    results.hidden = false;
    prepare();
    ensurePairings();
    redraw();
  });
  return section;
};

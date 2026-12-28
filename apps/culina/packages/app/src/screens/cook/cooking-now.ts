// The two screens over one set of ticked ingredients (issues 19 and 228): "What I have", #/cook/have,
// where the cook ticks what is at hand and sees what it can become and what fits with it, and
// "Cooking now", #/cook/now, where the same ingredients are in the pan: the order they go in, when
// to add and what the pan may still need. Nothing ticked is written to the stock: it is a draft in
// the drafts store, not a dish (docs/behaviour.md). The ranking is `fitView` (src/pairing/view.ts);
// the search, its order and the filter "Without meat and fish" are src/cooking/view.ts, the foods
// offered at the start src/cooking/starters.ts; when to add is the add-stage table
// (src/stage/view.ts), what the pan may still need the dish editor's section
// (../editor/taste-needs.ts); no arithmetic here.
import { inStageOrder } from '@culina/engine';
import { catalogueBelow } from '../../characters/below';
import { catalogueEntries, ingredientLabel, loadNames } from '../../classics/names';
import { pressHold } from '@nexumia-de/hospes/frame';
import {
  PAN_KEY,
  panDraft,
  readPan,
  withAdded,
  withoutId,
  withRestored,
  withUndone,
} from '../../cooking/pan';
import { freshClosed, freshCounts, type ListPart } from '../../cooking/role-groups';
import { SECTION_MORE, listedRows } from '../../cooking/sections';
import { startersOf } from '../../cooking/starters';
import { PAGE, offeredIngredients, rankPan, type Offered, type Ranking } from '../../cooking/view';
import { phaseWords, type Phase } from '../../cooking/words';
import { currentDishFilter } from '../../browse/filter';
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
import { browserStore, readCookingList, writeCookingList } from '../../prefs';
import type { IngredientRecord } from '../../records';
import { hashFor } from '../../router';
import { appLang } from '../../shared/locale';
import { withEnglishNames } from '../../shared/names';
import { el } from '../../shell/el';
import { becomeSection } from './cooking-become';
import { saver } from './cooking-save';
import { pageHead } from '../../shell/page-head';
import { showToast } from '../../shell/toast';
import { ADD_STAGE_TABLE } from '../../stage/table';
import { stageText } from '../../stage/view';
import { strings } from '../../strings';
import { drawKeepingFocus, keepFocusAs } from '../editor/form-bits';
import { storeText } from '../editor/store-text';
import { tasteNeeds } from '../editor/taste-needs';
import { tick } from '../dish-filter';
import { nextId } from '../fields';
import { panSection } from './cooking-pan';
import { listNotes } from './cooking-notes';
import { foundNodes, moreButton, rankedNodes } from './cooking-rows';
import { starterSection } from './cooking-starters';

export const cookingNowScreen = (phase: Phase): HTMLElement => {
  const t = phaseWords(strings.cooking, phase);
  const cooking = phase === 'cooking';
  const section = el('section', 'screen cooking-now');
  pageHead({
    title: t.title,
    back: cooking
      ? { label: t.backToHave, href: hashFor('cook', undefined, 'have') }
      : { label: strings.cook.backToCook, href: hashFor('cook') },
  });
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
  let shown = freshCounts();
  /** The groups folded, kept while the screen is open; the choice of one list is kept on the device. */
  const closed = new Set<ListPart>(freshClosed());
  let { oneList } = readCookingList(browserStore());
  let started = false;
  /** The last tick was one of the common foods: they stay to pick from. */
  let picking = false;

  const recordOf = (id: string): IngredientRecord | undefined =>
    getIngredient(id) ?? catalogue.get(id);
  const searchedRecord = (id: string): IngredientRecord | undefined => {
    const own = getIngredient(id);
    return own === undefined ? catalogue.get(id) : withEnglishNames(own, catalogue.get(id));
  };
  const names: PairingNames = {
    parentOf: (id) => recordOf(id)?.parentId,
    nameOf: (id) => ingredientLabel(id, appLang),
  };
  // What the pan holds that something can name: an id nothing knows is never shown.
  const panLines = (): { ingredient: string; name: string }[] =>
    ids
      .filter((id) => recordOf(id) !== undefined)
      .map((id) => ({ ingredient: id, name: names.nameOf(id) }));

  const pan = panSection(phase, {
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
  // The focus stays in the field after a tap on what it found, so the tick is said here.
  const said = el('p', 'sr-only');
  said.setAttribute('role', 'status');
  const starters = starterSection((id) => add(id, true));
  const results = el('div', 'cooking-results');
  const footer = el('div', 'cooking-basis');
  const roleBasis = el('p', 'muted', strings.pairing.roleBasis);
  footer.append(
    el('p', 'muted', t.basis),
    roleBasis,
    el('p', 'muted', strings.pairing.limits),
    el('p', 'muted', `${strings.pairing.source} ${strings.pairing.links}`),
    ...(cooking ? [el('p', 'muted', strings.stages.basis)] : []),
  );
  const needs = tasteNeeds({ lines: () => panLines(), folded: true });
  // Late answers redraw only when no finger is down: a row replaced under it loses the tap.
  const press = pressHold(section);
  // The section answers later; its answer redraws the results (declared below).
  const become = becomeSection(names.nameOf, () => press.run(() => drawResults()));
  const stageOf = (id: string) =>
    cooking ? stageText(id, names.parentOf, strings.stages, appLang) : undefined;

  const oneListTick = tick('cooking-one-list-tick', t.oneList, oneList, (on) => {
    oneList = on;
    writeCookingList(browserStore(), { oneList });
    shown = freshCounts();
    drawResults();
  });
  const oneListInput = oneListTick.querySelector('input');
  if (oneListInput !== null) keepFocusAs(oneListInput, 'one-list');
  const oneListRow = el('div', 'tick-choices cooking-one-list');
  oneListRow.append(oneListTick);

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

  /** The way to the cook's own components and dishes with the one ticked ingredient. */
  const mineWith = (): HTMLElement[] => {
    const [id] = ids;
    if (cooking || id === undefined || ids.length > 1 || getIngredient(id) === undefined) return [];
    const link = el('a', 'btn quiet cooking-mine-with', t.mineWith(names.nameOf(id)));
    link.href = hashFor('cook', id, 'with');
    keepFocusAs(link, 'mine-with');
    return [link];
  };

  // Every draw puts controls in anew: the one that had the focus has it afterwards (issue 283).
  const drawResults = (): void => drawKeepingFocus(section, putResults);
  const redraw = (): void => drawKeepingFocus(section, putAll);

  const putResults = (): void => {
    const lines = panLines();
    const searching = query.trim() !== '';
    const { rows, grouped } = listedRows(ranking, query, {
      recordOf: searchedRecord,
      loaded,
      parentOf: names.parentOf,
      isOwn: (id) => !catalogue.has(id),
      lang: appLang,
    });
    const handlers = { words: t, onAdd: add, stageOf };
    const nodes: HTMLElement[] = [
      ...listNotes({
        words: t,
        meatFree,
        offered,
        ticked: lines.length > 0,
        pairings: pairState,
        known: ranking.known,
      }),
    ];
    if (searching || !ranking.known) nodes.push(...foundNodes(rows, count, handlers));
    else
      nodes.push(
        oneListRow,
        ...rankedNodes(rows, {
          ...handlers,
          oneList,
          recordOf,
          shown,
          onMore: (part) => {
            shown = { ...shown, [part]: shown[part] + SECTION_MORE };
            drawResults();
          },
          closed,
          onFold: (part, open) => void (open ? closed.delete(part) : closed.add(part)),
        }),
      );
    if (rows.length === 0 && searching && started)
      nodes.push(el('p', 'muted cooking-none', t.noMatch));
    if (searching && rows.length > count)
      nodes.push(
        moreButton(Math.min(PAGE, rows.length - count), 'found', () => {
          count += PAGE;
          drawResults();
        }),
      );
    if (grouped) nodes.push(el('p', 'muted cooking-grouped', t.grouped));
    roleBasis.hidden = oneList;
    if (become.busy()) results.setAttribute('aria-busy', 'true');
    else results.removeAttribute('aria-busy');
    const heading = searching ? t.foundHeading : lines.length > 0 ? t.listHeading : undefined;
    starters.draw(
      (ids.length === 0 || picking) && !searching ? startersOf(offered.records, ids, appLang) : [],
    );
    // While a word is typed what it finds stands right under the field, and nothing else.
    results.replaceChildren(
      ...(searching ? [] : [...become.nodes(), ...mineWith()]),
      ...(heading === undefined ? [] : [el('h2', 'cooking-list-heading', heading)]),
      ...nodes,
      ...(cooking && !searching ? [needs.element] : []),
    );
  };

  const putAll = (): void => {
    ranking = rankPan(panLines(), offered.records, loaded, names, AFFINITIES);
    const lines = panLines();
    const ticked = lines.map((line) => line.ingredient);
    const inPan = cooking ? inStageOrder(ticked, ADD_STAGE_TABLE, names.parentOf) : ticked;
    pan.draw(inPan.map((id) => ({ id, name: names.nameOf(id) })));
    needs.element.hidden = lines.length === 0;
    footer.hidden = lines.length === 0;
    needs.refresh();
    // In the order the chips show, so "uses: …" names them in that order too.
    become.refresh(inPan);
    putResults();
  };

  const ensurePairings = (): void => {
    if (pairState !== 'idle' || ids.length === 0) return;
    pairState = 'loading';
    void loadPairings().then((result) => {
      loaded = result;
      pairState = result === undefined ? 'failed' : 'ready';
      press.run(redraw);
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

  function add(id: string, fromStart = false): void {
    const searched = query !== '';
    picking = fromStart;
    query = '';
    search.value = '';
    count = PAGE;
    change(withAdded(ids, id));
    said.textContent = t.added(names.nameOf(id));
    // A word was typed: on to the next one, with the keyboard still open. Else it stays closed.
    if (searched) search.focus();
    else pan.focusHeading();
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
    showToast(t.startedOver, {
      label: t.undo,
      run: () => {
        picking = false;
        change(withUndone(before, ids));
      },
    });
  }
  const save = saver(
    () => panLines().map((line) => line.ingredient),
    () => catalogue,
  );

  search.addEventListener('input', () => {
    query = search.value;
    count = PAGE;
    shown = freshCounts();
    drawResults();
  });
  // A press on a found row leaves the focus in the field, so the keyboard does not close and open.
  results.addEventListener('mousedown', (e) => {
    if (query !== '') e.preventDefault();
  });
  section.append(pan.node, searchWrap, said, starters.node, results, footer);

  // Nothing is drawn before the pan and the names are there: a chip never shows an id.
  pan.node.hidden = true;
  starters.node.hidden = true;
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

// The running app without a screen: the shipped content (the classics, the techniques and the
// ingredient catalogue, read through the web app's own readers), the stock of the shown space
// (the web app's stock space on the host package's loop), the ticks of a person, the one filter
// over the dishes (the web app's `DishFilter` on the web app's entries) and Cook's one list with
// "Only with what I have" and the order "Use up first" (the web app's `dishListView`, asked of the
// finder with `readyKeysOf` and `useUpFrom`, kept under the web app's `culina.cookList`), in the
// web app's groups (`groupRows`), "Without shopping" (the web app's `withoutShoppingOf` on the
// staples of the stock, with the filling it names for a frame), and a shipped dish as it is cooked
// with the cook's choice of filling (the web app's `classics/choices.ts`) and what a frame says
// (`shownOfClassic`, `classics/combinations.ts`). The screens read
// `state()` and are told when it changed.
// No `gi://` here, so Node tests run it.
import type { Classic, Lang } from '@culina/engine';
import type { SpaceView, Store, SyncStatus } from '@nexumia-de/hospes';
import {
  CHARACTER_TABLE,
  COOK_LIST_KEY,
  COUNTRIES,
  COURSE_ORDER,
  DISH_FILTER_KEY,
  SPACE_KEY,
  applyFillings,
  asChosen,
  chooseCombination,
  chooseFilling,
  classics,
  combinationChoices,
  dishClassics,
  fillingChoices,
  framesNow,
  groupRows,
  createStockSpace,
  dishListView,
  entryOfClassic,
  itemsFromRecords,
  loadCatalogue,
  loadContent,
  matchesFilter,
  monthOf,
  offeredBy,
  parseCookList,
  parseDishFilter,
  readyKeysOf,
  restoreEdit,
  SEASONS,
  seasonNames,
  shownOfClassic,
  techniques,
  tickEdit,
  untickEdit,
  useUpFrom,
  withoutShoppingOf,
  type CombinationChoice,
  type CookList,
  type CookSource,
  type DishEntry,
  type DishFilter,
  type Filling,
  type FillingChoice,
  type IngredientRecord,
  type ListRow,
  type KeyValueStore,
  type Offered,
  type RowGroup,
  type SeasonLine,
  type ShownResult,
  type StockRecord,
  type StockSpace,
  type StockSpaceOptions,
  type StockUndo,
  type UseUpNow,
} from '@culina/app/core';
import { findFoods, type FoundFood } from './find-foods';
import { createStaples, type Staples } from './staples';

/** The keys of the preferences file; the style is the app's, the others are the web app's. */
export const PREFS = {
  style: 'style',
  cookList: COOK_LIST_KEY,
  space: SPACE_KEY,
  dishes: DISH_FILTER_KEY,
} as const;

export interface SessionState {
  /** `loading` until the first read; `failed` when the files cannot be read; `no-content` when the built-in data is damaged. */
  phase: 'loading' | 'ready' | 'failed' | 'no-content';
  spaces: SpaceView[];
  /** The space whose stock is used. */
  space?: SpaceView;
  /** The items of the used space that the catalogue knows, in record order. */
  stock: readonly StockRecord[];
}

/** Cook's one list for a filter and the kept choices, as the web app's `dishListView` gives it. */
export interface CookView {
  /** The dishes that pass, by name, or in the order "Use up first". */
  rows: ListRow[];
  /**
   * By name, the same rows in the web app's groups (the frames, then by course); undefined where
   * the list stays flat: the order "Use up first", or fewer than two groups left.
   */
  groups?: RowGroup[];
  /** How many dishes there are before any choice. */
  total: number;
  /** In the order "Use up first": the finder's answer (the marks, whether any item is dated, names). */
  useUp?: UseUpNow;
  /** "Only with what I have" is on and nothing is ticked: the list gives way to the way to tick. */
  noStock: boolean;
  /**
   * No item of the shown space is a staple, there or out (the web app's `staplesSetUp`): "Without
   * shopping" can find nothing, and the filter says what it needs.
   */
  noStaples: boolean;
}

export interface SessionOptions {
  store: Store;
  /** The web app's `classics.json` as one value. */
  content: unknown;
  /** The web app's `ingredient-catalogue.json` as one value. */
  catalogue: unknown;
  lang: Lang;
  /** The day the finder ranks for, `YYYY-MM-DD`. */
  today: () => string;
  now: () => string;
  /** A new id, for an entry of the shopping list ("It's gone"). */
  newId: () => string;
  prefs: { get(key: string): string | null; set(key: string, value: string): boolean };
  names: { home: string; unnamed: string };
  adapter: StockSpaceOptions['adapter'];
  isVisible?: () => boolean;
  isOnline?: () => boolean;
  /** For tests: the loop's timers. */
  setTimer?: StockSpaceOptions['setTimer'];
  clearTimer?: StockSpaceOptions['clearTimer'];
}

export interface Session {
  /** Reads the content once; false when the built-in data is damaged. Call before `load`. */
  open(): Promise<boolean>;
  /** The ingredients of the catalogue by id (empty until `open`). */
  catalogue(): ReadonlyMap<string, IngredientRecord>;
  /**
   * The catalogue's foods with a name that matches, the food itself first; none for an empty text.
   * One in `keep` that matches is listed even where a group of the same name stands for it.
   */
  find(query: string, keep?: ReadonlySet<string>): FoundFood[];
  state(): SessionState;
  /** Calls `listener` after every change of the state or of a sync status; returns the way to stop. */
  subscribe(listener: () => void): () => void;
  /** Reads the spaces and the stock again. Never rejects. */
  load(): Promise<void>;
  /** Uses the stock of another space and remembers the choice. */
  choose(spaceId: string): Promise<void>;
  /** Every dish as the web app's entry, in the order of the content (empty until `open`). */
  entries(): readonly DishEntry[];
  /** The choices the filter offers: the characters, courses and cuisines the dishes have. */
  offered(): Offered;
  /**
   * The dishes that pass the filter, in the order of the content; "Without shopping" as in
   * `cookView`.
   */
  dishes(filter: DishFilter): DishEntry[];
  /** The kept filter over the dishes (the web app's key, shared by the list and the finder). */
  dishFilter(): DishFilter;
  /** Keeps the filter and tells the listeners, so that every page shows it. */
  setDishFilter(filter: DishFilter): void;
  /**
   * Cook's kept choices, "Only with what I have" and the order (the web app's key); the order "Not
   * cooked for long" of the web app is read as by name (no own dishes here).
   */
  cookList(): CookList;
  /** Keeps them and tells the listeners. */
  setCookList(list: CookList): void;
  /**
   * Cook's one list: the dishes that pass the filter and the choices, in the chosen order. With
   * "Without shopping" a frame the staples allow only with another filling gets that filling, as
   * in the web app (`applyFillings`: for as long as the app runs, never stored).
   */
  cookView(filter: DishFilter, list: CookList): CookView;
  /**
   * A shipped dish as it is cooked: without the alternatives of its slots, each slot filled as the
   * cook chose (the web app's `asChosen`); what the dish page and the cook page show. Undefined
   * for an id the content lacks.
   */
  dish(id: string): Classic | undefined;
  /**
   * The same dish for some portions, as the web app's dish and cook screens show it
   * (`shownOfClassic`): the lines, the source and the steps, a frame's with "Taste and adjust" last.
   * No technique counts as learned (no skills store here). Undefined for an id the content lacks.
   */
  shown(id: string, portions: number, nameOf: (id: string) => string): ShownResult | undefined;
  /**
   * What of a dish's lines is harvested in the month of the app's clock, by the season table: the
   * names of the table's entries in the order of the lines, each once, an optional line not counted;
   * empty when there is none (the web app's line "In season now").
   */
  inSeason(lines: readonly SeasonLine[], nameOf: (id: string) => string): string[];
  /** The slots of a dish that have a choice of filling, the one in the dish first (`fillingChoices`). */
  fillings(id: string): FillingChoice[];
  /**
   * Fills a slot with another of its recipes, for as long as the app runs (the web app's
   * `chooseFilling`: the shipped filling clears the choice, an id that is no recipe of the slot
   * changes nothing, a change sets the dish's step back to the first). From then on the entries and
   * Cook's list judge the frame as chosen, and the subscribers are told. @returns whether it changed.
   */
  chooseFilling(id: string, slotIndex: number, componentId: string): boolean;
  /**
   * Fills several slots at once, as a dish of "What it can become" was offered (the web app's
   * `applyFillings`); told once, otherwise as `chooseFilling`.
   */
  applyFilling(id: string, filling: Filling): void;
  /** A frame's named combinations and which one the dish shows now; empty for a dish without any. */
  combinations(id: string): CombinationChoice[];
  /**
   * Fills every slot with a choice as the combination at `index` says (the web app's
   * `chooseCombination`); told once, otherwise as `chooseFilling`. @returns whether it changed.
   */
  chooseCombination(id: string, index: number): boolean;
  /** Marks an ingredient as there. @returns false when nothing could be written. */
  tick(ingredientId: string): Promise<boolean>;
  /** Marks it as not there. @returns what Undo needs, or undefined when it was not there or nothing could be written. */
  untick(ingredientId: string): Promise<StockUndo | undefined>;
  /** Takes an untick back. */
  restore(undo: StockUndo): Promise<boolean>;
  /** "Your staples" of the shown space. */
  staples: Staples;
  status(): SyncStatus | undefined;
  /** The window came to the front or the connection is back. */
  wake(): void;
  stop(): void;
}

export function createSession(options: SessionOptions): Session {
  const { prefs, lang } = options;
  const listeners = new Set<() => void>();
  let names: ReadonlyMap<string, IngredientRecord> = new Map();
  let current: SessionState = { phase: 'loading', spaces: [], stock: [] };
  let content = true;
  let stopped = false;
  /**
   * The entries, with the classics they were made of: `dishClassics` is a new array after a choice
   * of filling, with every other dish the same object, so only the chosen frame is made again.
   */
  let made:
    | { classics: readonly Classic[]; entries: DishEntry[]; byClassic: Map<Classic, DishEntry> }
    | undefined;
  let byKey: { entries: DishEntry[]; map: ReadonlyMap<string, DishEntry> } | undefined;
  /**
   * The finder's answers for one stock on one day and one set of dishes, asked once: the stock list
   * is replaced, never changed, when the records change, and the dishes when a filling is chosen,
   * so their identity says whether to ask again.
   */
  let asked:
    | {
        stock: readonly StockRecord[];
        today: string;
        classics: readonly Classic[];
        ready?: Set<string>;
        useUp?: UseUpNow;
        noShopping?: Set<string>;
      }
    | undefined;
  /** The entries, made once the catalogue is read (the characters need it). */
  const allEntries = (): DishEntry[] => {
    const now = dishClassics();
    if (made?.classics !== now) {
      const lookup = (id: string): IngredientRecord | undefined => names.get(id);
      const kept = made?.byClassic;
      const byClassic = new Map<Classic, DishEntry>();
      const entries = now.map((classic) => {
        const entry = kept?.get(classic) ?? entryOfClassic(classic, lookup, lang);
        byClassic.set(classic, entry);
        return entry;
      });
      made = { classics: now, entries, byClassic };
    }
    return made.entries;
  };

  const tell = (): void => {
    for (const listener of [...listeners]) listener();
  };
  /** A key of the collection stands for a catalogue ingredient, or the record is not shown. */
  const resolve = (key: string) =>
    names.has(key) ? { kind: 'ingredient' as const, id: key } : undefined;

  const keyValue: KeyValueStore = {
    getItem: (key) => prefs.get(key),
    setItem: (key, value) => void prefs.set(key, value),
  };

  const space: StockSpace = createStockSpace({
    shared: options.store,
    now: options.now,
    prefs: keyValue,
    names: options.names,
    shownCount: (records) =>
      new Set(itemsFromRecords(records, resolve).map((item) => item.ref.id)).size,
    onRecords: () => {
      const read = space.state();
      current = {
        phase: content ? read.phase : 'no-content',
        spaces: read.spaces,
        ...(read.space ? { space: read.space } : {}),
        stock: itemsFromRecords(read.records, resolve),
      };
      tell();
    },
    adapter: options.adapter,
    ...(options.isVisible ? { isVisible: options.isVisible } : {}),
    ...(options.isOnline ? { isOnline: options.isOnline } : {}),
    ...(options.setTimer ? { setTimer: options.setTimer } : {}),
    ...(options.clearTimer ? { clearTimer: options.clearTimer } : {}),
  });

  const staples = createStaples({
    space,
    catalogue: () => names,
    stock: () => current.stock,
    lang,
    now: options.now,
    newId: options.newId,
  });

  const asFetch = (value: unknown) => () =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(value) });

  const change = async <T>(
    decide: Parameters<StockSpace['change']>[0],
  ): Promise<{ ok: true; outcome: T } | { ok: false }> => {
    const done = await space.change(decide);
    return done.ok ? { ok: true, outcome: done.outcome as T } : { ok: false };
  };

  /** The stock alone is the source: the native app has no notebook, the dishes are the shipped ones. */
  const sourceNow = (): CookSource => ({
    ingredients: [],
    components: [],
    dishes: [],
    stock: current.stock,
  });

  /** The finder's answers for the stock, the day and the dishes as they are now, kept until one changes. */
  const answers = (today: string): NonNullable<typeof asked> => {
    const classicsNow = dishClassics();
    if (
      asked === undefined ||
      asked.stock !== current.stock ||
      asked.today !== today ||
      asked.classics !== classicsNow
    ) {
      asked = { stock: current.stock, today, classics: classicsNow };
    }
    return asked;
  };

  /**
   * The keys of the dishes the staples alone allow (the web app's `withoutShoppingNow`, on the
   * stock of the shown space). A frame they allow only with another filling gets it, so the
   * dishes are new after it and the answers are kept for them.
   */
  const withoutShopping = (today: string): Set<string> => {
    const kept = answers(today);
    if (kept.noShopping !== undefined) return kept.noShopping;
    const found = withoutShoppingOf(
      sourceNow(),
      today,
      { classics: kept.classics, catalogue: names, lang },
      framesNow(),
    );
    applyFillings(found.fillings);
    const now = answers(today);
    now.noShopping = found.keys;
    return found.keys;
  };

  /** A dish as shipped, its alternatives still in it. */
  const shipped = (id: string): Classic | undefined => classics().find((c) => c.id === id);
  const dish = (id: string): Classic | undefined => {
    const classic = shipped(id);
    return classic === undefined ? undefined : asChosen(classic);
  };

  return {
    async open() {
      const shipped = await loadContent(asFetch(options.content));
      const entries = await loadCatalogue(asFetch(options.catalogue));
      names = new Map((entries ?? []).map((entry) => [entry.id, entry]));
      content = shipped.classics.length > 0 && names.size > 0;
      made = undefined;
      byKey = undefined;
      asked = undefined;
      return content;
    },
    catalogue: () => names,
    find: (query, keep) => findFoods(names, query, lang, keep),
    state: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async load() {
      if (stopped) return;
      await space.load();
    },
    choose: (spaceId) => space.choose(spaceId),
    entries: () => allEntries(),
    offered: () =>
      offeredBy(allEntries(), {
        characters: CHARACTER_TABLE.map((entry) => entry.id),
        courses: COURSE_ORDER,
        cuisines: COUNTRIES,
      }),
    dishes(filter) {
      const staples = filter.noShopping === true ? withoutShopping(options.today()) : undefined;
      return allEntries().filter((entry) => matchesFilter(entry, filter, staples));
    },
    dishFilter: () => {
      // "Favourites only" asks for the marks of the web app's notebook; the native app has none, so a
      // kept choice would hide every dish: it is left out.
      const filter = { ...parseDishFilter(prefs.get(PREFS.dishes)) };
      delete filter.favouritesOnly;
      return filter;
    },
    setDishFilter(filter) {
      prefs.set(PREFS.dishes, JSON.stringify(filter));
      // Every page that shows the filter or what it narrows draws again.
      tell();
    },
    cookList: () => {
      // "Not cooked for long" orders own dishes by the day they were cooked and "Favourites first"
      // puts the marked dishes first; the native app has no notebook, so it has no such dish and
      // does not offer either order: a kept one is by name.
      const list = parseCookList(prefs.get(PREFS.cookList));
      return list.order === 'not-cooked' || list.order === 'favourites'
        ? { ...list, order: 'name' }
        : list;
    },
    setCookList(list) {
      prefs.set(PREFS.cookList, JSON.stringify(list));
      tell();
    },
    cookView(filter, list) {
      const today = options.today();
      // First, as it may give a frame another filling: the entries are read after it.
      const noShopping = filter.noShopping === true ? withoutShopping(today) : undefined;
      const entries = allEntries();
      const kept = answers(today);
      const source = sourceNow();
      const shipped = { classics: kept.classics, catalogue: names, lang };
      if (list.have && kept.ready === undefined) kept.ready = readyKeysOf(source, today, shipped);
      if (list.order === 'use-up' && kept.useUp === undefined) {
        if (byKey?.entries !== entries)
          byKey = { entries, map: new Map(entries.map((entry) => [entry.key, entry])) };
        kept.useUp = useUpFrom(source, today, byKey.map, shipped);
      }
      const useUp = list.order === 'use-up' ? kept.useUp : undefined;
      const view = dishListView(entries, filter, '', lang, {
        ...(list.have && kept.ready !== undefined ? { ready: kept.ready } : {}),
        ...(useUp === undefined ? {} : { useUp: useUp.marks }),
        ...(noShopping === undefined ? {} : { noShopping }),
      });
      // By name the list stands in the web app's groups; "Use up first" is one list in its order.
      const groups = list.order === 'name' ? groupRows(view.rows) : undefined;
      return {
        rows: view.rows,
        ...(groups === undefined ? {} : { groups }),
        total: view.total,
        ...(useUp === undefined ? {} : { useUp }),
        noStock: list.have && current.stock.length === 0,
        noStaples: staples.now().length === 0,
      };
    },
    dish,
    shown(id, portions, nameOf) {
      const classic = dish(id);
      if (classic === undefined) return undefined;
      const lookup = (key: string): IngredientRecord | undefined => names.get(key);
      const known = techniques();
      return shownOfClassic(classic, portions, { lang, nameOf, lookup, known, learned: new Set() });
    },
    fillings(id) {
      const classic = shipped(id);
      return classic === undefined ? [] : fillingChoices(classic, lang);
    },
    chooseFilling(id, slotIndex, componentId) {
      const classic = shipped(id);
      if (classic === undefined || !chooseFilling(classic, slotIndex, componentId)) return false;
      // Cook's list judges the frame as chosen (`dishClassics`): the pages that show it draw again.
      tell();
      return true;
    },
    applyFilling(id, filling) {
      applyFillings(new Map([[id, filling]]));
      tell();
    },
    combinations(id) {
      const classic = shipped(id);
      return classic === undefined ? [] : combinationChoices(classic, lang);
    },
    chooseCombination(id, index) {
      const classic = shipped(id);
      if (classic === undefined || !chooseCombination(classic, lang, index)) return false;
      tell();
      return true;
    },
    inSeason: (lines, nameOf) =>
      seasonNames(lines, monthOf(options.today()), SEASONS, {
        parentOf: (id) => names.get(id)?.parentId,
        nameOf,
      }),
    async tick(ingredientId) {
      if (!names.has(ingredientId)) return false;
      return (await change((records) => tickEdit(records, ingredientId, false))).ok;
    },
    async untick(ingredientId) {
      const done = await change<StockUndo>((records) => untickEdit(records, ingredientId));
      return done.ok ? done.outcome : undefined;
    },
    async restore(undo) {
      return (await change((records) => restoreEdit(records, undo))).ok;
    },
    staples,
    status: () => space.status(),
    wake: () => space.wake(),
    stop() {
      stopped = true;
      space.stop();
      listeners.clear();
    },
  };
}

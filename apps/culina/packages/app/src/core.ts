// What the app is without a screen, for a second shell: the native Linux app (packages/linux)
// shows the same classics, amounts, steps and finder with the same engine, content and sync.
// Nothing here touches the DOM. Texts are the web app's own (`strings`), chosen once by the
// device's language when the modules load (`classics/lang.ts`).
export {
  classics,
  dishClassics,
  loadContent,
  readContent,
  substitutes,
  techniques,
} from './classics/content';
export type { Fetcher as ContentFetcher } from './classics/content';
export { loadCatalogue, readCatalogue } from './catalogue/load';
export type { Fetcher as CatalogueFetcher } from './catalogue/load';
export { COUNTRIES, classicRows, countryChoices, isCountry } from './classics/list-view';
export type { ClassicRow as ClassicListRow, CountryChoice } from './classics/list-view';
export { dishView } from './classics/dish-view';
export type { ComponentView, DishView, LineView, NameOf } from './classics/dish-view';
export { cookView } from './classics/cook-view';
export type { StepView } from './classics/cook-view';
export { portionsOf, setPortions, setStep, stepOf } from './classics/session';
export {
  asChosen,
  chooseFilling,
  fillingChoices,
  resetChoices,
  withChoices,
} from './classics/choices';
export type { FillingChoice } from './classics/choices';
// What a frame says (issues 71 and 153): the named combinations, why each part is there and the
// questions; its last step "Taste and adjust" is among the steps of `shownOfClassic`.
export { chooseCombination, combinationChoices } from './classics/combinations';
export type { CombinationChoice } from './classics/combinations';
export { questionViews, whyViews } from './classics/framework-view';
export type { QuestionView, WhyView } from './classics/framework-view';
export { shownOfClassic } from './dishes/shown';
export type { ShownDish, ShownResult } from './dishes/shown';
export { roleLabel } from './components/names';
export { monthOf, seasonNames } from './season/dish';
export type { SeasonLine, SeasonNames } from './season/dish';
export { SEASONS } from './season/table';
export { currentLang } from './classics/lang';
export { findClassics } from './cook/classic-finder';
export type { Shipped } from './cook/finder';
export { useUpWords } from './cook/rows';
export { readyKeysOf } from './dishes/ready-now';
export { applyFillings, framesNow, withoutShoppingOf } from './dishes/without-shopping';
export type { Filling } from './dishes/fillings';
export type { WithoutShopping } from './dishes/without-shopping';
// "What it can become" (issue 248): the rule, its words and the way to work it off beside the page.
export { panDishesOf, panDishesSteps } from './dishes/pan-dishes';
export type { PanDish } from './dishes/pan-dishes';
export { lacksLine } from './dishes/lacks-line';
export { inSlices } from './dishes/in-slices';
export { useUpFrom, useUpNote } from './dishes/use-up-order';
export type { UseUpNow } from './dishes/use-up-order';
export type { UseUpMark } from './cook/one-list';
export type { FoundClassics } from './cook/classic-finder';
export { classicLookup, classicRow } from './cook/classic-rows';
export type { ClassicRow } from './cook/classic-rows';
export { lookupOf } from './cook/lookup';
export type { CookSource } from './cook/input';
export { cookInput } from './cook/input';
export {
  COOK_KEY,
  COOK_LIST_KEY,
  DEFAULT_COOK_FILTERS,
  MAX_LACKING,
  COOKING_LIST_KEY,
  SPACE_KEY,
  parseCookFilters,
  parseCookList,
  parseCookingList,
} from './prefs';
export type { CookFilters, CookList, CookOrder, KeyValueStore } from './prefs';
export { createStockSpace } from './shared-stock/space';
export type {
  ChangeTarget,
  StockSpace,
  StockSpaceOptions,
  StockSpaceState,
} from './shared-stock/space';
export { handOver, undoHandOver } from './shared-list/hand-over';
export type { HandOver, ListUndo } from './shared-list/hand-over';
export type { HandOverLine, HandOverOutcome } from '@nexumia-de/list';
export {
  classicListLines,
  freeListLines,
  listAmountText,
  shippedDishKey,
} from './shared-list/lines';
export type { ClassicLinesInput } from './shared-list/lines';
export { goneListing } from './shared-list/gone';
export { itemsFromRecords } from './shared-stock/items';
export type { ResolveKey } from './shared-stock/items';
export { goneEdit, restoreEdit, saveEdit, tickEdit, untickEdit } from './shared-stock/edits';
export type { Decision, StockUndo, SyncRecord } from './shared-stock/edits';
export { markGoneIn } from './shared-stock/mark-gone';
export { restoreStaplesEdit, staplesEdit } from './shared-stock/staples-edit';
export { STOCK } from './shared-stock/value';
export { displayName, matchesAnyName } from './shared/names';
export { strings, stringsDe, stringsEn } from './strings';
export type { Strings } from './strings';
export type { IngredientRecord, StockRecord } from './records';
export { entryOfClassic } from './browse/entry';
export type { DishEntry } from './browse/entry';
export {
  COURSE_ORDER,
  DISH_FILTER_KEY,
  isEmptyFilter,
  matchesFilter,
  offeredBy,
  parseDishFilter,
} from './browse/filter';
export type { DishFilter, Offered } from './browse/filter';
export { dishListView } from './browse/list-view';
export type { CookNarrowing, DishListView, ListRow } from './browse/list-view';
export { GROUP_COURSES, groupRows } from './browse/groups';
export type { GroupId, RowGroup } from './browse/groups';
export { CHARACTER_TABLE } from './characters/table';
export { characterLabel } from './characters/view';
// "Goes with" on a dish, "What I have" and "Cooking now" (issues 25 and 228): the ranking, the pan, when to add and what
// the pan may still need, for the native app; the pairing data files are read with these readers.
export { AFFINITIES } from './pairing/affinity';
export type { AffinityTable } from './pairing/affinity';
export { preparePairings, readLinks, readPairings } from './pairing/load';
export type { LoadedPairings } from './pairing/load';
export type { PairingLine, PairingNames, PairingRow } from './pairing/view';
export { GOES_WITH_ROWS, goesWith, pairingLinesOf } from './pairing/goes-with';
export type { GoesWith } from './pairing/goes-with';
export { PAGE as COOKING_PAGE, offeredIngredients, rankPan, searchRows } from './cooking/view';
export type { CookingRow, Offered as OfferedIngredients, Ranking } from './cooking/view';
export {
  SECTIONS,
  SECTION_MORE,
  SECTION_ROWS,
  listedRows,
  sectionOf,
  sectionsOf,
} from './cooking/sections';
export type { ListedRows, Section } from './cooking/sections';
export {
  ROLE_ROWS,
  fitWord,
  freshClosed,
  freshCounts,
  partHeading,
  partsOf,
} from './cooking/role-groups';
export type { ListPart } from './cooking/role-groups';
export { panDraft, readPan, withAdded, withRestored, withUndone, withoutId } from './cooking/pan';
export { startersOf } from './cooking/starters';
export type { StarterChoice } from './cooking/starters';
export { phaseWords } from './cooking/words';
export type { Phase } from './cooking/words';
export { ADD_STAGE_TABLE } from './stage/table';
export { stageText } from './stage/view';
export type { StageText } from './stage/view';
export { knownWithoutMeatAndFish, tasteView } from './taste/view';
export type { TasteNeed, TasteView } from './taste/view';
export { needText, needsSummary } from './taste/words';
// "Your staples" (issue 143): the preselection, which are set up and which are out.
export { STAPLES, assumedStaples, initialStaples, listedStaples, stapleIds } from './stock/staples';
export { outStaples } from './stock/gone-staples';
export type { OutStaple } from './stock/gone-staples';
export { belowOf } from './characters/classes';

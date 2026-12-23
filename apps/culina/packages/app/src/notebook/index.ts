// The screens' one access point to the notebook: reads from the in-memory cache, writes through
// the local store. Replaces the example data module as the screens' data access.
export * from './read';
export { removeRecord, saveRecord } from './actions';
export type { WritableKind } from './actions';
export { learnedSkills, setLearned } from './skills';
export {
  clearCooked,
  cookedByFamily,
  cookedDishes,
  cookedOn,
  markCooked,
  onCookedChange,
} from './cooked';
export { clearVerdict, giveVerdict, onVerdictChange, verdictOf } from './verdicts';
export { giveVerdictToday } from './verdict-today';
export type { VerdictToday } from './verdict-today';
export { isFavourite, markedDishes, onFavouriteChange, setFavourite } from './favourites';
export type { Marked } from './favourites';
export { addExamples } from './examples';
export { dropDraft, draftKey, keepDraft, loadDraft } from './drafts';
export { newId } from './ids';
export { reloadNotebook } from './load';
export { startNotebook } from './start';
export {
  addStockItem,
  bringStapleBack,
  getStockItem,
  listGoneStaples,
  listStock,
  markGone,
  removeStockItem,
  restoreStock,
  saveStockItem,
  stockName,
  stockOf,
  tick,
  untick,
  writeStaples,
} from './stock';
export type { GoneStaple, StockUndo } from './stock';
export { subscribe, today } from './state';
export * from './versions';
export {
  makeVariation,
  removeFamily,
  removeTasting,
  restoreFamily,
  restoreVersion,
  saveTasting,
} from './versions-actions';
export { canonicalLines, familyView } from './family-view';
export {
  chooseStockSpace,
  listStatus,
  listWriter,
  onStockStatus,
  stockSpaces,
  stockStatus,
  stockOnline,
  stockUnavailable,
  wakeStock,
} from './stock-spaces';
export type { SpaceView, SyncStatus } from './stock-spaces';

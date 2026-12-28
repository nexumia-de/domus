// What the app is without a screen, for a second shell: the native Linux app
// (packages/linux) shows the same list with the same actions, texts and sync.
// Nothing here touches the DOM.
export { CHANGE_DELAY_MS, createApp } from './app';
export type { App, AppOptions, AppState } from './app';
export {
  addCategory,
  addToList,
  clearBought,
  editEntry,
  removeCategory,
  removeEntries,
  renameCategory,
  restoreEntries,
  setBought,
  setCategoryHidden,
  setPriority,
} from './list/actions';
export type { EntryEdit, ListDeps, NewEntry } from './list/actions';
export { typedEntry } from './list/typed';
export type { AmountField } from './list/typed';
export { categoriesOf, orderOf } from './list/categories';
export { builtInWords, categoryNow, ownWords, removeWord, setWord } from './list/words';
export type { OwnWord } from './list/words';
export { dayText } from './list/day';
export { appName, originText, whyText } from './list/origin';
export type { Category } from './list/categories';
export { CATEGORIES, COLLECTIONS } from './list/model';
export { LIST } from '@nexumia-de/list';
export { ago, statusText } from './list/status';
export { KEYS, autoSyncOf } from './prefs';
export type { Lang, Prefs, Theme } from './prefs';
export { stringsEn } from './strings';
export type { Strings } from './strings';
export { stringsDe } from './strings-de';
export type { KitchenowlStatus, KitchenowlStatusFailure } from './app';
export { bridgeCycle } from './kitchenowl/bridge';
export type { BridgeResult } from './kitchenowl/bridge';
export { KitchenowlError, createKitchenowlClient } from './kitchenowl/client';
export type { Fetch, KitchenowlClient, KitchenowlFailure, Named } from './kitchenowl/client';
export {
  KITCHENOWL,
  configOf,
  connectKitchenowl,
  disconnectKitchenowl,
  instanceUrl,
} from './kitchenowl/config';
export type { KitchenowlConfig } from './kitchenowl/config';

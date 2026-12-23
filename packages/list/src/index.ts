// The public entry of the list package: the entry of the household's shopping list and the rules
// every app that writes it follows. The apps and the test vectors use nothing else.
export { DEFAULT_PRIORITY, PRIORITIES, isPriority } from './priority';
export type { Priority } from './priority';
export { OTHER_CATEGORY } from './types';
export type { Entry, EntryFields, Origin } from './types';
export { compareText, sortKey } from './sort-key';
export { newEntryCategory, sameThing } from './category';
export type { CatalogueMatch, EarlierEntry } from './category';
export { addEntry } from './add-entry';
export { USUAL_ITEMS, USUAL_ITEMS_SOURCE, recognise, usualCategory, wordKey } from './usual-items';
export type { Recognised } from './usual-items';
export { CATEGORIES, categoryWordsOf, wordsIn } from './category-words';
export type { CategoryWords } from './category-words';
export { LIST, entriesOf, isEntryValue } from './record';
export type { StoredRecord } from './record';
export { entryName, planAdd, planAdds, valueFor } from './plan-add';
export type { AddInput, AddPlan, PlanDeps, Put } from './plan-add';
export { handOverEdit, sameValue, undoHandOverEdit } from './hand-over';
export type { HandOverLine, HandOverOutcome, ListEdit, ListWrite, UndoOutcome } from './hand-over';
export { handOverSummary, handOverTexts, undoSaid, writtenNames } from './hand-over-texts';
export type { HandOverTexts } from './hand-over-texts';

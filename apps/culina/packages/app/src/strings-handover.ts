// Texts of the hand-over on a dish's page: what the stock lacks for the dish (or, with
// nothing in stock, what the dish needs), put on the
// household's shopping list (the sister app, Emptio: "Shopping List"). Plain, no judging word.
// The button, the space, what happened and Undo are the shared list package's words.
import { handOverTexts } from '@nexumia-de/list';

export const handOverStrings = {
  ...handOverTexts.en,
  /** The offer under the ingredients against the stock; `n` is at least one. */
  lacking: {
    none: (n: number): string =>
      n === 1
        ? 'The stock lacks 1 ingredient for this.'
        : `The stock lacks ${n} ingredients for this.`,
    /** This page put some of them on the list already: `listed` of `n`. */
    some: (n: number, listed: number): string =>
      `The stock lacks ${n} ${n === 1 ? 'ingredient' : 'ingredients'} for this; ${listed} of them on the shopping list as needed now.`,
    /** Every ingredient that lacks is on the list from this page: no button then. */
    done: (n: number): string =>
      n === 1
        ? 'The 1 ingredient the stock lacks for this is on the shopping list.'
        : `The ${n} ingredients the stock lacks for this are on the shopping list.`,
  },
  /** The same offer while the stock holds nothing: what the dish needs. */
  needed: {
    none: (n: number): string =>
      n === 1 ? 'This needs 1 ingredient.' : `This needs ${n} ingredients.`,
    some: (n: number, listed: number): string =>
      `This needs ${n} ${n === 1 ? 'ingredient' : 'ingredients'}; ${listed} of them on the shopping list as needed now.`,
    done: (n: number): string =>
      n === 1
        ? 'The 1 ingredient this needs is on the shopping list.'
        : `The ${n} ingredients this needs are on the shopping list.`,
  },
  /** The confirmation could not be loaded (offline without the app's cache, a failed request). */
  loadProblem: 'This could not be opened. Try again.',
  /** The app was updated while this page was open: its parts no longer match. */
  updated: 'Cook’s Workbench was updated. Reload it to use the shopping list.',
  heading: 'For the shopping list',
  linesLabel: 'What goes on the shopping list',
  /** Over the ticked lines while the stock holds nothing. */
  untick: 'Untick what you have.',
  /** Over the unticked staples while the stock holds nothing. */
  usualHeading: 'Usually in the kitchen: tick what you need',
  freeHeading: 'Not in the catalogue, no amount',
  /** A list file that could not be read or sent lately (the list's sync status). */
  notSynced:
    'The shopping list could not be synced lately. What you put on it stays on this device until it can.',
  confirm: (n: number): string => `Put ${n} on the list`,
  cancel: 'Cancel',
  /** Lines on the list whose amount is not the one the dish asks now; the list is not changed. */
  differ: (n: number): string =>
    n === 1
      ? 'For 1 of them the list has a different amount from what the dish needs now; the list was not changed.'
      : `For ${n} of them the list has a different amount from what the dish needs now; the list was not changed.`,
  differLabel: 'Amounts on the list and needed now',
  /**
   * One such line: the amount on the list (none: undefined) and the one asked now; `own` is the
   * part of it this dish put there, where the entry is shared.
   */
  difference: (name: string, listed: string | undefined, asked: string, own?: string): string =>
    `${name}: on the list ${listed ?? 'without an amount'}${own === undefined ? '' : `, ${own} of it for this dish`}, needed now ${asked}`,
  open: 'Open the shopping list',
  undo: 'Undo',
};

// Texts of "What it may still need" in the dish editor and Cooking now: for a taste nothing brings, a
// line of the kind "Flat or heavy? Add something sour: lime juice, vinegar or yoghurt.", whose judgement
// the table is and whose measurement. Wording never says that a
// dish is wrong or that something must be added: it is a hint of this app, from a table written by
// an AI model. The effects of the table are in docs/taste-effects.md.
import type { NeedEffect } from '@culina/engine';

export const tasteStrings = {
  heading: 'What it may still need',
  empty: 'Add an ingredient and it says here what its taste may still want.',
  loading: 'Loading the flavour data…',
  notLoaded: 'The flavour data could not be loaded, so nothing can be suggested.',
  covered: 'It has something sour, salty, savoury, fresh, rich, sweet, hot and crunchy.',
  words: {
    sour: { ask: 'Flat or heavy?', add: 'something sour' },
    salty: { ask: 'Dull?', add: 'something salty' },
    umami: { ask: 'Thin?', add: 'something savoury' },
    fresh: { ask: 'Heavy or dull?', add: 'something fresh' },
    fat: { ask: 'Dry or sharp?', add: 'some fat' },
    sweet: { ask: 'Harsh or sour?', add: 'a touch of sweet' },
    hot: { ask: 'Too mild?', add: 'some heat' },
    crunchy: { ask: 'Soft all through?', add: 'something crunchy' },
  } satisfies Record<NeedEffect, { ask: string; add: string }>,
  /** The closed fold's quiet line (Cooking now): what nothing brings yet, "sour, salty, fresh". */
  short: {
    sour: 'sour',
    salty: 'salty',
    umami: 'savoury',
    fresh: 'fresh',
    fat: 'rich',
    sweet: 'sweet',
    hot: 'hot',
    crunchy: 'crunchy',
    covered: 'all in',
    loading: 'loading…',
    notLoaded: 'not loaded',
  } satisfies Record<NeedEffect | 'covered' | 'loading' | 'notLoaded', string>,
  /** The sentence of a hint with ingredients to try; `list` is "a, b or c". */
  hint: (ask: string, add: string, list: string): string => `${ask} Add ${add}: ${list}.`,
  /** The sentence of a hint when the list has nothing to name. */
  hintBare: (ask: string, add: string): string => `${ask} Add ${add}.`,
  /** An ingredient and what it goes with, "lime (goes with carrot, coconut oil)". */
  offer: (name: string, goesWith: string): string =>
    goesWith === '' ? name : `${name} (goes with ${goesWith})`,
  /** The word before the last of a list. */
  or: 'or',
  unknown: (names: string): string => `Not in the table, so not counted: ${names}.`,
  basis: 'A judgement of this app, written by an AI model. Nobody has cooked it.',
  /** The panel's line, when a food named in the section has measured tastes; `names` "a, b". */
  measured: (names: string): string =>
    `Sweet, sour, bitter, savoury and salty of ${names}: measured by a trained taste panel (Wageningen University, Taste, Fat and Texture Database, CC BY-SA 4.0).`,
  /** The basis after the panel's line. */
  basisRest:
    'Everything else is a judgement of this app, written by an AI model. Nobody has cooked it.',
  presence: 'It knows what an ingredient brings, not how much of it is in the pan.',
  filter: 'With “Without meat and fish” set, only ingredients without meat and fish are suggested.',
  filterLeftOut: 'An ingredient the catalogue cannot place is left out.',
};

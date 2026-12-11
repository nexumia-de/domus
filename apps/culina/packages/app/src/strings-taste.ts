// Texts of "What it may still need" in the dish editor: for a taste effect nothing brings, a hint of
// the kind "if it tastes flat, try …", whose judgement the table is and whose measurement. Wording never says that a
// dish is wrong or that something must be added: it is a hint of this app, from a table written by
// an AI model. The effects of the table are in docs/taste-effects.md.
import type { HintEffect } from '@culina/engine';

export const tasteStrings = {
  heading: 'What it may still need',
  empty: 'Add an ingredient and it says here what its taste may still want.',
  loading: 'Loading the flavour data…',
  notLoaded: 'The flavour data could not be loaded, so nothing can be suggested.',
  covered: 'Something sour, salty, savoury and fresh is already in it.',
  words: {
    sour: { none: 'Nothing sour yet.', when: 'If it tastes flat or heavy' },
    salty: { none: 'Nothing salty yet.', when: 'If it tastes dull' },
    umami: { none: 'Nothing savoury (umami) yet.', when: 'If it tastes thin' },
    fresh: { none: 'Nothing fresh yet.', when: 'If it tastes heavy or dull' },
  } satisfies Record<HintEffect, { none: string; when: string }>,
  /** The closed fold's quiet line (Cooking now): what nothing brings yet, "sour, salty, fresh". */
  short: {
    sour: 'sour',
    salty: 'salty',
    umami: 'savoury',
    fresh: 'fresh',
    covered: 'sour, salty, savoury and fresh are in',
    loading: 'loading…',
    notLoaded: 'not loaded',
  } satisfies Record<HintEffect | 'covered' | 'loading' | 'notLoaded', string>,
  /** The sentence of a hint with ingredients to try; `list` is "a, b or c". */
  hint: (none: string, when: string, list: string): string => `${none} ${when}, try ${list}.`,
  /** The sentence of a hint when nothing that brings the effect fits what is in the pan. */
  hintBare: (none: string): string => `${none} Nothing in the table fits what is in the pan.`,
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

// A classic: a shipped dish of one named source, one file per dish. Never stored. Its amounts are
// as the source gives them, in the source's own unit words; the engine derives grams and portions.
import type { ComponentRef, FoodState } from '../components/types';
import type { TextStep } from '../steps/types';
import type { I18nText } from '../text/i18n';

/** The countries the app has a name for: a classic's country and a dish's cuisine (`country` in common.schema.json). */
export const COUNTRY_CODES = [
  'de',
  'it',
  'fr',
  'es',
  'gb',
  'gr',
  'tr',
  'us',
  'mx',
  'in',
  'th',
  'cn',
  'jp',
] as const;

export type Country = (typeof COUNTRY_CODES)[number];

/** Where a dish sits in a meal, for a classic and a dish of the notebook alike (`course` in common.schema.json). */
export const COURSE_IDS = [
  'starter',
  'soup',
  'main',
  'side',
  'dessert',
  'baking',
  'sauce',
  'breakfast',
  'snack',
] as const;

export type Course = (typeof COURSE_IDS)[number];

/** An amount as the source gives it: `value`, or a range from `value` to `max`; `unit` is an id of the unit table or a word of `units`. */
export interface SourceAmount {
  value: number;
  max?: number;
  unit: string;
  /** The short original wording, for example `1 Pfund`. */
  original?: string;
}

/** A source unit word that is not in the unit table: its size and where the equivalence was read. */
export interface ClassicUnit {
  kind: 'mass' | 'volume' | 'count';
  /** Grams (mass), millilitres (volume) or pieces (count) in one unit of the word. */
  factor: number;
  read: string;
}

/** An ingredient is a catalogue ingredient or a component (`ref`), or, while the catalogue lacks it, a `wanted` name. */
interface Ingredient {
  key?: string;
  ref?: ComponentRef;
  wanted?: I18nText;
  amount?: SourceAmount;
  /** True when we settled the amount; an entry of `settled` explains it. */
  settled?: true;
}

/** What a line without an amount says, where the source says it: "to taste" or "as needed". */
export type AmountWord = 'to-taste' | 'as-needed';

export interface ClassicLine extends Ingredient {
  role?: string;
  state?: FoodState;
  /** Cooking help for the line, shown with it and when cooking. */
  note?: I18nText;
  /** A remark about the source (no amount, an unreadable scan, a choice we made); shown only in the dish's source section. */
  sourceNote?: I18nText;
  /** Only on a line without `amount`, and only where the source says "to taste" or "as needed". */
  amountWord?: AmountWord;
}

export interface ClassicSlot extends Ingredient {
  role: string;
  optional?: boolean;
}

/** Where a component of a frame comes from: the shipped recipe it was taken from, with that recipe's source. */
export interface ComponentFrom {
  recipe: string;
  name: I18nText;
  source: ClassicSource;
  /** Whether that recipe is vegetarian, so that a frame can say so for the parts chosen. */
  vegetarian?: boolean;
}

export interface ClassicComponent {
  id: string;
  name: I18nText;
  role?: string;
  lines: readonly ClassicLine[];
  steps?: readonly TextStep[];
  /** Only in a frame: the recipe this component is, which keeps its own source. */
  from?: ComponentFrom;
}

/** Something we settled where the source is vague; `target` is `persons` or `<component id>/<line key>` (`slots/<key>` for a slot). */
export interface Settled {
  what: string;
  value: string;
  reason: string;
  target?: string;
}

/** A source the recipe follows, read by the transcriber. */
export interface CitedSource {
  author: string;
  title: string;
  year: number;
  place: string;
  url: string;
  licence?: string;
  own?: undefined;
}

/**
 * The project's own recipe: written from general cooking knowledge, not from a source
 * (docs/decisions/own-recipes.md). There is nothing to cite; the app says so.
 */
export interface OwnSource {
  own: true;
  year: number;
}

export type ClassicSource = CitedSource | OwnSource;

/**
 * What a shipped file is: a `base` to build one's own dishes on (components with slots, and
 * alternatives held for a slot), or a `dish` as one source gives it. A file without `kind` is a dish.
 */
export type ClassicKind = 'base' | 'dish';

/** Where a question's answer was read: a work, the place in it and the sentence it rests on. */
export interface QuestionSource {
  title: string;
  place: string;
  url?: string;
  licence?: string;
  sentence: string;
}

/**
 * What a frame says around its slots (docs/classic-format.md, What a frame says): composed by the
 * build from the frame file, by slot index and component id.
 */
export interface ClassicFramework {
  /** Per slot (index into `slots`): what it brings and the technique its work uses. */
  why?: readonly { slot: number; text: I18nText; technique?: string }[];
  /** The last step "Taste and adjust": the levers (taste effects) and what to do, with amounts. */
  taste?: { levers: readonly string[]; text: I18nText };
  /** Named fillings: per slot index the component that fills it; other slots keep the shipped one. */
  combinations?: readonly {
    name: I18nText;
    choose: readonly { slot: number; component: string }[];
  }[];
  /** Questions with answers, each the app's judgement or from a named source. */
  questions?: readonly (
    | { question: I18nText; answer: I18nText; judgement: true; source?: undefined }
    | { question: I18nText; answer: I18nText; source: QuestionSource; judgement?: undefined }
  )[];
}

export interface Classic {
  id: string;
  kind?: ClassicKind;
  /**
   * True for a frame (tacos, a plate): a base the project put together from shipped recipes
   * (docs/classic-format.md, A frame). Its components say where they come from (`from`).
   */
  frame?: true;
  name: I18nText;
  originalName: string;
  country: Country;
  vegetarian: boolean;
  course: Course;
  source: ClassicSource;
  persons: { value: number; basis: 'stated' | 'settled' };
  units?: Readonly<Record<string, ClassicUnit>>;
  components?: readonly ClassicComponent[];
  slots: readonly ClassicSlot[];
  settled: readonly Settled[];
  check: { method: 'page-image' | 'second-edition' | 'second-reader'; note: string };
  note?: I18nText;
  /** A frame only: why each slot is there, taste and adjust, combinations, questions. */
  framework?: ClassicFramework;
}

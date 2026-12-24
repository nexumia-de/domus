/** The theme preference, kept in localStorage under one key. Storage may be missing or throw. */
export const THEME_KEY = 'culina.theme';

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface AttributeTarget {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

/** Anything that is not a known theme means Follow system. */
export const parseTheme = (value: unknown): Theme =>
  THEMES.find((theme) => theme === value) ?? 'system';

export const browserStore = (): KeyValueStore | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const readTheme = (store: KeyValueStore | null): Theme => {
  try {
    return parseTheme(store?.getItem(THEME_KEY));
  } catch {
    return 'system';
  }
};

/** False when the choice could not be kept (no storage, quota, private mode). */
export const writeTheme = (store: KeyValueStore | null, theme: Theme): boolean => {
  try {
    if (!store) return false;
    store.setItem(THEME_KEY, theme);
    return true;
  } catch {
    return false;
  }
};

/** Follow system removes the attribute, so the media query in tokens.css decides. */
export const applyTheme = (root: AttributeTarget, theme: Theme): void => {
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
};

/**
 * The finder's own two choices, kept in localStorage like the theme: the role and how much may
 * lack. What the user feels like (origin, character, course, cuisine, without meat and fish) is the
 * one dish filter (`browse/filter.ts`, key `culina.dishes`), shared with the Dishes list.
 */
export const COOK_KEY = 'culina.cook';

export const MAX_LACKING = 3;

export interface CookFilters {
  /** Only what covers this role; undefined: any. */
  role?: string;
  /** Lines that may be lacking, 0 to `MAX_LACKING`. */
  lacking: number;
}

/** The countries of the shipped dishes, in the order the filters offer them. */
export const CLASSIC_COUNTRIES = [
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

export const DEFAULT_COOK_FILTERS: CookFilters = { lacking: 1 };

const rawOf = (value: unknown): Record<string, unknown> | undefined => {
  let raw: unknown = value;
  if (typeof value === 'string') {
    try {
      raw = JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : undefined;
};

/**
 * Anything unreadable is the default; a value out of range is the default for that field. Any
 * other field is not read: an older version kept a country and "without meat and fish" for the
 * classics here, and they are ignored (never carried into the dish filter), so an old choice
 * cannot narrow a list behind the user's back; they fall away the next time this entry is written.
 */
export const parseCookFilters = (value: unknown): CookFilters => {
  const raw = rawOf(value);
  if (raw === undefined) return { ...DEFAULT_COOK_FILTERS };
  const { role, lacking } = raw;
  return {
    ...(typeof role === 'string' && role !== '' ? { role } : {}),
    lacking:
      typeof lacking === 'number' &&
      Number.isInteger(lacking) &&
      lacking >= 0 &&
      lacking <= MAX_LACKING
        ? lacking
        : DEFAULT_COOK_FILTERS.lacking,
  };
};

export const readCookFilters = (store: KeyValueStore | null): CookFilters => {
  try {
    return parseCookFilters(store?.getItem(COOK_KEY));
  } catch {
    return { ...DEFAULT_COOK_FILTERS };
  }
};

/** False when the choice could not be kept (no storage, quota, private mode). */
export const writeCookFilters = (store: KeyValueStore | null, filters: CookFilters): boolean => {
  try {
    if (!store) return false;
    store.setItem(COOK_KEY, JSON.stringify(filters));
    return true;
  } catch {
    return false;
  }
};

/**
 * The two choices of the one list of Dishes (docs/decisions/cook-screen.md), kept like the theme: "Only
 * with what I have" and the order, by name, "Use up first", "Not cooked for long" (`not-cooked`,
 * since 2026-11-24) or "Favourites first" (`favourites`, since 2026-11-27); an older build reads
 * either of the last two as by name. What the user feels like is the one
 * dish filter (`culina.dishes`); the finder's own two choices are `culina.cook`.
 */
export const COOK_LIST_KEY = 'culina.cookList';

export const COOK_ORDERS = ['name', 'use-up', 'not-cooked', 'favourites'] as const;
export type CookOrder = (typeof COOK_ORDERS)[number];

export interface CookList {
  /** Only the dishes whose every required line the stock covers today. */
  have: boolean;
  order: CookOrder;
}

export const DEFAULT_COOK_LIST: CookList = { have: false, order: 'name' };

/** Anything unreadable is the default; each field falls back on its own. */
export const parseCookList = (value: unknown): CookList => {
  const raw = rawOf(value);
  if (raw === undefined) return { ...DEFAULT_COOK_LIST };
  const order = COOK_ORDERS.find((o) => o === raw.order);
  return { have: raw.have === true, order: order ?? DEFAULT_COOK_LIST.order };
};

export const readCookList = (store: KeyValueStore | null): CookList => {
  try {
    return parseCookList(store?.getItem(COOK_LIST_KEY));
  } catch {
    return { ...DEFAULT_COOK_LIST };
  }
};

/** False when the choice could not be kept (no storage, quota, private mode). */
export const writeCookList = (store: KeyValueStore | null, list: CookList): boolean => {
  try {
    if (!store) return false;
    store.setItem(COOK_LIST_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

/**
 * How "What fits" of "What I have" and "Cooking now" is shown (issue 210): grouped by role, or all
 * in one list by fit. Kept like the theme; anything unreadable is by role.
 */
export const COOKING_LIST_KEY = 'culina.cookingList';

export interface CookingListChoice {
  oneList: boolean;
}

export const parseCookingList = (value: unknown): CookingListChoice => ({
  oneList: rawOf(value)?.oneList === true,
});

export const readCookingList = (store: KeyValueStore | null): CookingListChoice => {
  try {
    return parseCookingList(store?.getItem(COOKING_LIST_KEY));
  } catch {
    return { oneList: false };
  }
};

/** False when the choice could not be kept (no storage, quota, private mode). */
export const writeCookingList = (
  store: KeyValueStore | null,
  choice: CookingListChoice,
): boolean => {
  try {
    if (!store) return false;
    store.setItem(COOKING_LIST_KEY, JSON.stringify(choice));
    return true;
  } catch {
    return false;
  }
};

/** Which space's stock this device shows (docs/decisions/stock-in-spaces.md); a space id. */
export const SPACE_KEY = 'culina.space';

export const readSpaceChoice = (store: KeyValueStore | null): string | null => {
  try {
    return store?.getItem(SPACE_KEY) ?? null;
  } catch {
    return null;
  }
};

/** False when the choice could not be kept (no storage, quota, private mode). */
export const writeSpaceChoice = (store: KeyValueStore | null, id: string): boolean => {
  try {
    if (!store) return false;
    store.setItem(SPACE_KEY, id);
    return true;
  } catch {
    return false;
  }
};

/** Set once the cook has set up the staples or declined the offer on Today; the offer is made once. */
export const STAPLES_OFFER_KEY = 'culina.staples-offer';

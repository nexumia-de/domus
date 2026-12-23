// Search and filters of the drinks list as a pure module: parsing them from
// the URL, writing them back, applying them to the model, and naming the
// active ones for the chips (docs/screens-browse.md#filters). The URL is the
// only place they live.

import { ALCOHOL_THRESHOLDS, isA, type AlcoholThresholds } from '@mixtura/engine';
import type { Availability } from '../../stock/derived';
import { alcoholOf } from './alcohol';
import type { BrowseModel, Drink } from './model';
import { searchWords } from './search';
import { bandOf, inBand } from './strength';
import { RATINGS, type Rating } from '../../ratings/source';

export interface Filters {
  q: string;
  template?: string;
  method?: string;
  base?: string;
  strength?: string;
  /** `yes`, `substitute` or `one`: what the stock allows (docs/screens-stock-settings.md#as-built). */
  makeable?: string;
  /** `none` or `low`: the alcohol class of the engine under the thresholds of Settings. */
  alcohol?: string;
  /** `draft`, `on-menu` or `retired`: the status the user set, which no built-in drink has; retired drinks show only under this filter. */
  status?: string;
  /** A rating of this device's person, `unrated`, or `together` (docs/ratings.md#filter). */
  rating?: string;
}

export const FILTER_KEYS = [
  'makeable',
  'status',
  'rating',
  'alcohol',
  'template',
  'method',
  'base',
  'strength',
] as const;
export const STATUS_VALUES = ['draft', 'on-menu', 'retired'] as const;
export const ALCOHOL_VALUES = ['none', 'low'] as const;
export const MAKEABLE_VALUES = ['yes', 'substitute', 'one'] as const;
export const RATING_VALUES = [...RATINGS, 'unrated', 'together'] as const;

/** What the ratings say of a drink, by lineage id: this device's rating, and whether all like it. */
export type RatedOf = (lineageId: string) => { mine: Rating | undefined; together: boolean };

function matchesRating(value: string, rated: RatedOf | undefined, lineageId: string): boolean {
  const r = rated?.(lineageId);
  if (value === 'together') return r?.together === true;
  if (value === 'unrated') return r?.mine === undefined;
  return r?.mine === value;
}

/** What the stock allows for each drink, by spec id; absent while nothing is in stock. */
export type AvailabilityMap = ReadonlyMap<string, Availability>;
const KIND = { yes: 'makeable', substitute: 'substitute', one: 'one' } as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

export function parseFilters(query: URLSearchParams): Filters {
  const filters: Filters = { q: (query.get('q') ?? '').trim() };
  for (const key of FILTER_KEYS) {
    const value = query.get(key);
    if (value) filters[key] = value;
  }
  return filters;
}

/** The query for these filters, in a fixed order; empty values are left out. */
export function filterParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  return params;
}

/** The filters with one group turned off, or set to `value`. */
export function withFilter(filters: Filters, key: FilterKey, value?: string): Filters {
  const next: Filters = { q: filters.q };
  for (const other of FILTER_KEYS) {
    const kept = other === key ? value : filters[other];
    if (kept !== undefined) next[other] = kept;
  }
  return next;
}

/** The search text alone: every filter off. */
export function withoutFilters(filters: Filters): Filters {
  return { q: filters.q };
}

export function activeFilters(filters: Filters): FilterKey[] {
  return FILTER_KEYS.filter((key) => filters[key]);
}

/** Search words are all required, each as a substring of the drink's search text. */
export function matchesSearch(drink: Drink, q: string): boolean {
  return searchWords(q).every((word) => drink.search.includes(word));
}

export function matchesFilters(
  model: BrowseModel,
  drink: Drink,
  filters: Filters,
  availability?: AvailabilityMap,
  thresholds: AlcoholThresholds = ALCOHOL_THRESHOLDS,
  rated?: RatedOf,
): boolean {
  const { spec } = drink;
  if (filters.q && !matchesSearch(drink, filters.q)) return false;
  if (filters.alcohol) {
    if (!(ALCOHOL_VALUES as readonly string[]).includes(filters.alcohol)) return false;
    if (alcoholOf(model, drink, thresholds).class !== filters.alcohol) return false;
  }
  if (filters.status && spec.status !== filters.status) return false;
  if (filters.rating && !matchesRating(filters.rating, rated, spec.lineageId)) return false;
  if (filters.makeable) {
    const wanted = KIND[filters.makeable as keyof typeof KIND];
    if (!wanted || availability?.get(spec.id)?.kind !== wanted) return false;
  }
  if (filters.template && spec.templateId !== filters.template) return false;
  if (filters.method && spec.method !== filters.method) return false;
  const base = filters.base;
  if (base && !model.baseIngredientsOf(spec).some((id) => isA(model.tree, id, base))) return false;
  if (filters.strength) {
    const band = bandOf(filters.strength);
    const abv = model.abvOf(spec);
    if (!band || abv === undefined || !inBand(band, abv)) return false;
  }
  return true;
}

/** The statuses some drink has, with their number of drinks; empty while the user gave none. */
export function statusCounts(
  model: BrowseModel,
): { id: (typeof STATUS_VALUES)[number]; count: number }[] {
  return STATUS_VALUES.map((id) => ({
    id,
    count: model.allDrinks.filter((d) => d.spec.status === id).length,
  })).filter(({ count }) => count > 0);
}

/** The drinks a list starts from: retired ones are in it only when the status filter asks for them. */
export const poolOf = (model: BrowseModel, filters: Filters): readonly Drink[] =>
  filters.status === 'retired' ? model.allDrinks : model.drinks;

export function applyFilters(
  model: BrowseModel,
  filters: Filters,
  from: readonly Drink[] = poolOf(model, filters),
  availability?: AvailabilityMap,
  thresholds: AlcoholThresholds = ALCOHOL_THRESHOLDS,
  rated?: RatedOf,
): Drink[] {
  return from.filter((drink) =>
    matchesFilters(model, drink, filters, availability, thresholds, rated),
  );
}

export interface Chip {
  key: FilterKey;
  label: string;
}

/** The active filters with the words the chips show; an id the data lacks shows as it is. */
export function chipsOf(
  model: BrowseModel,
  filters: Filters,
  words: {
    template: (name: string) => string;
    makeable: (value: string) => string;
    alcohol: (value: string) => string;
    status?: (value: string) => string;
    rating?: (value: string) => string;
    base: (name: string) => string;
  },
): Chip[] {
  const chips: Chip[] = [];
  for (const key of activeFilters(filters)) {
    const value = filters[key] as string;
    const label = {
      makeable: () => words.makeable(value),
      alcohol: () => words.alcohol(value),
      status: () => words.status?.(value) ?? value,
      rating: () => words.rating?.(value) ?? value,
      template: () => words.template(model.templateById.get(value)?.name ?? value),
      method: () => model.vocabulary.methods.find((m) => m.id === value)?.name ?? value,
      base: () => words.base(model.ingredientName(value) ?? value),
      strength: () => bandOf(value)?.label ?? value,
    }[key]();
    chips.push({ key, label });
  }
  return chips;
}

// What is in season: a table of months per produce is read for a month that comes in (the engine
// has no clock). An ingredient stands for itself or for its nearest ancestor the table names, so a
// variety below "Apples" has the apples' season. An ingredient the table does not name has no
// season: pantry goods are never "out of season". The table is data of the app
// (docs/season-table.md); nothing here knows a region.

/** One produce of the table. Months are 1 (January) to 12. */
export interface SeasonEntry {
  /** The months it is harvested. Empty: no season of its own, and none from the entry above it. */
  months: readonly number[];
  /** The months it is sold from store after the harvest. */
  stored?: readonly number[];
}

/** The table by ingredient id. */
export type SeasonTable = ReadonlyMap<string, SeasonEntry>;

/** The id of the ingredient above an ingredient, undefined at the top. */
export type ParentOf = (id: string) => string | undefined;

/** `fresh`: harvested in the month; `stored`: sold from store; `out`: neither. */
export type SeasonState = 'fresh' | 'stored' | 'out';

/** The nearest of the id and its ancestors that the table names; a loop of parents ends. */
export function seasonKey(id: string, table: SeasonTable, parentOf: ParentOf): string | undefined {
  const seen = new Set<string>();
  for (let at: string | undefined = id; at !== undefined && !seen.has(at); at = parentOf(at)) {
    if (table.has(at)) return at;
    seen.add(at);
  }
  return undefined;
}

/**
 * The season of an ingredient in a month.
 *
 * @param month - 1 to 12.
 * @returns undefined for an ingredient without a season (not in the table, or under an entry
 *   without months) and for a month that is none.
 */
export function seasonOf(
  id: string,
  month: number,
  table: SeasonTable,
  parentOf: ParentOf,
): SeasonState | undefined {
  if (!Number.isInteger(month) || month < 1 || month > 12) return undefined;
  const key = seasonKey(id, table, parentOf);
  const entry = key === undefined ? undefined : table.get(key);
  if (entry === undefined || entry.months.length === 0) return undefined;
  if (entry.months.includes(month)) return 'fresh';
  return entry.stored?.includes(month) === true ? 'stored' : 'out';
}

/**
 * Which of some ingredients are harvested in a month, as the table's entries they stand for: in
 * the order met, each entry once (two varieties of apple are "Apples" once).
 */
export function inSeason(
  ids: readonly string[],
  month: number,
  table: SeasonTable,
  parentOf: ParentOf,
): string[] {
  const found: string[] = [];
  for (const id of ids) {
    if (seasonOf(id, month, table, parentOf) !== 'fresh') continue;
    const key = seasonKey(id, table, parentOf);
    if (key !== undefined && !found.includes(key)) found.push(key);
  }
  return found;
}

/** A dish with its characteristic produce: what fills a slot or is a main line, no garnish. */
export interface SeasonDish {
  id: string;
  produce: readonly string[];
}

/** A dish with the table's entries that are harvested in the month. */
export interface SeasonalDish {
  id: string;
  inSeason: string[];
}

/**
 * The dishes with produce in season, those with the most first; dishes with as many stay in the
 * order given. A dish with none is left out.
 */
export function seasonalDishes(
  dishes: readonly SeasonDish[],
  month: number,
  table: SeasonTable,
  parentOf: ParentOf,
): SeasonalDish[] {
  return dishes
    .map((dish) => ({ id: dish.id, inSeason: inSeason(dish.produce, month, table, parentOf) }))
    .filter((dish) => dish.inSeason.length > 0)
    .map((dish, index) => ({ dish, index }))
    .sort((a, b) => b.dish.inSeason.length - a.dish.inSeason.length || a.index - b.index)
    .map(({ dish }) => dish);
}

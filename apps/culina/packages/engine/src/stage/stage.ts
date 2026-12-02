// When an ingredient goes into a pan or pot: a table names, for an ingredient or a group, one of
// seven stages, and for a stew a second one where it really differs. An ingredient stands for
// itself or for its nearest ancestor the table names, so a variety below "Carrots" has the
// carrots' stage. An ingredient the table does not name has no stage; one the table names without
// a stage (the main item, a flour, a fruit) has none either and takes none from above. The table
// is data of the app (docs/add-stages.md); nothing here knows a language.

/** The stages, in the order of a cook: the fat first, the finish off the heat. */
export const ADD_STAGES = [
  'fat',
  'aromatics',
  'hard',
  'medium',
  'soft',
  'liquid',
  'finish',
] as const;

export type AddStage = (typeof ADD_STAGES)[number];

/** One entry of the table; one without `stage` says that the ingredient has no moment. */
export interface AddStageEntry {
  stage?: AddStage;
  /** The stage in a stew, only where it differs from `stage`. */
  stew?: AddStage;
}

/** The table by ingredient id. */
export type AddStageTable = ReadonlyMap<string, AddStageEntry>;

/** The id of the ingredient above an ingredient, undefined at the top. */
export type ParentOf = (id: string) => string | undefined;

/** What the table says about an ingredient: the entry it stands for and its stages. */
export interface AddStageOf {
  /** The id of the table's entry: the ingredient or the nearest ancestor that the table names. */
  entry: string;
  stage: AddStage;
  stew?: AddStage;
}

/** The nearest of the id and its ancestors that the table names; a loop of parents ends. */
export function addStageKey(
  id: string,
  table: AddStageTable,
  parentOf: ParentOf,
): string | undefined {
  const seen = new Set<string>();
  for (let at: string | undefined = id; at !== undefined && !seen.has(at); at = parentOf(at)) {
    if (table.has(at)) return at;
    seen.add(at);
  }
  return undefined;
}

/**
 * The stage of an ingredient.
 *
 * @returns undefined when the table does not name the ingredient or an ancestor, and when the
 *   entry it stands for has no stage: the app shows nothing then, never a guess.
 */
export function addStageOf(
  id: string,
  table: AddStageTable,
  parentOf: ParentOf,
): AddStageOf | undefined {
  const key = addStageKey(id, table, parentOf);
  const entry = key === undefined ? undefined : table.get(key);
  if (key === undefined || entry?.stage === undefined) return undefined;
  const found: AddStageOf = { entry: key, stage: entry.stage };
  if (entry.stew !== undefined && entry.stew !== entry.stage) found.stew = entry.stew;
  return found;
}

/**
 * The ingredients of a pan in the order a cook adds them: by stage, the ones with the same stage
 * in the order given; an ingredient without a stage comes last, also in the order given.
 */
export function inStageOrder(
  ids: readonly string[],
  table: AddStageTable,
  parentOf: ParentOf,
): string[] {
  const rank = (id: string): number => {
    const stage = addStageOf(id, table, parentOf)?.stage;
    return stage === undefined ? ADD_STAGES.length : ADD_STAGES.indexOf(stage);
  };
  return ids
    .map((id, index) => ({ id, index, rank: rank(id) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ id }) => id);
}

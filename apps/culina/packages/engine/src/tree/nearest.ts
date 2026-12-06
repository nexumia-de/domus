// The walk the ingredient tables share (season, add stages, taste effects): an ingredient stands for itself or
// for its nearest ancestor a table names, so a variety below "Carrots" reads the carrots' entry.

/** The id of the ingredient above an ingredient, undefined at the top. */
export type ParentOf = (id: string) => string | undefined;

/** The nearest of the id and its ancestors that the table names; a loop of parents ends. */
export function nearestKey(
  id: string,
  table: ReadonlyMap<string, unknown>,
  parentOf: ParentOf,
): string | undefined {
  const seen = new Set<string>();
  for (let at: string | undefined = id; at !== undefined && !seen.has(at); at = parentOf(at)) {
    if (table.has(at)) return at;
    seen.add(at);
  }
  return undefined;
}

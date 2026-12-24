// The project's own English aliases for catalogue entries (a hand-kept overlay) and how they are
// merged: everyday British and American words the catalogue's own names do not hold ("Minced
// beef", "Courgettes"). Pure. Rules in docs/ingredient-catalogue.md (English aliases); change both
// together.

/** The `source` text of a merged entry. */
export const englishSource = (date) => `Own aliases of the project, ${date}`;

/**
 * Entries with the overlay's aliases as `names.en`; its `name` is the entry's own English name. An
 * entry the overlay does not have loses an earlier `names.en` (nothing else writes one); an overlay
 * id the catalogue does not have is reported. The input is not changed.
 */
export const mergeEnglishNames = (ingredients, overlay) => {
  const known = new Set(ingredients.map((row) => row.id));
  const unknown = Object.keys(overlay.names).filter((id) => !known.has(id));
  const source = englishSource(overlay.dataset.date);
  let merged = 0;
  const rows = ingredients.map((row) => {
    const own = overlay.names[row.id];
    if (own === undefined && row.names?.en === undefined) return row;
    const names = { ...row.names };
    delete names.en;
    if (own !== undefined) {
      merged += 1;
      names.en = { name: row.name, aliases: own.aliases, source };
    }
    return { ...row, names };
  });
  return { ingredients: rows, merged, unknown };
};

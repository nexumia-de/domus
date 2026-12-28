// The English name of a built-in ingredient that is shown under a German one (de/seed.ts), so that
// a search finds both. On the ingredient in memory only: the seed file, the records a person makes
// and the export have no such field. Pure.
import type { Ingredient } from './types';

/** A built-in ingredient with a German name; `nameEn` is the name the data has. */
export interface TranslatedIngredient extends Ingredient {
  nameEn: string;
}

/** The English name; undefined when the shown name is the only one. */
export const englishName = (ingredient: Ingredient | undefined): string | undefined =>
  (ingredient as Partial<TranslatedIngredient> | undefined)?.nameEn;

/** The names an ingredient is found by, the shown one first. */
export const namesOf = (ingredient: Ingredient | undefined): string[] =>
  [ingredient?.name, englishName(ingredient)].filter((name) => name !== undefined);

// Searching the ingredient tree by name and showing where an ingredient
// sits in it; the swap sheet and the editor's picker share this.

import { ancestors } from '@mixtura/engine';
import { englishName } from '../browse/english-name';
import { searchBy, searchWords } from '../browse/search';
import type { BrowseModel } from '../browse/model';

/** The place in the tree, "Spirits › Rum". */
export function pathOf(model: BrowseModel, id: string): string {
  const chain = (ancestors(model.tree, id) ?? []).slice().reverse();
  return chain.map((a) => model.ingredientName(a) ?? a).join(' › ');
}

/**
 * Ingredient ids whose name contains every word of `query`, best match first
 * (browse/search.ts); none without a word.
 */
export function searchIngredients(model: BrowseModel, query: string): readonly string[] {
  if (searchWords(query).length === 0) return [];
  return searchBy(model.tree.ids, query, (id) => ({
    name: model.ingredientName(id) ?? id,
    nameEn: englishName(model.tree.byId.get(id)),
  }));
}

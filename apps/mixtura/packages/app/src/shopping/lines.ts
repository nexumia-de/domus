// What Mixtura asks the household's shopping list for (docs/screens-stock-settings.md, "On the
// shopping list"): the name as the screen shows it, no amount (stock is bottles, not amounts) and
// where it comes from. An entry carries no ingredient id: the ids of the list are those of
// Culina's food catalogue, Mixtura's are its own, and by name the bottle is the same thing as one a
// person typed.
import { resolveProperty } from '@mixtura/engine';
import type { AddInput } from '@nexumia-de/list';
import type { BrowseModel } from '../screens/browse/model';
import { hasStock } from '../stock/derived';
import type { StockRecords } from '../stock/marks';
import { resultsFor } from '../stock/spec-results';

/** The origin key of Buy Next, the same in every language (packages/list/docs/entry.md). */
export const BUY_NEXT = 'buy-next';

/** What comes from the tap and is never put on the list; ids of the built-in data. */
const NOT_BOUGHT: ReadonlySet<string> = new Set(['water']);

export const isBought = (id: string): boolean => !NOT_BOUGHT.has(id);

export interface Wanted {
  id: string;
  name: string;
}

/** The line of one ingredient. Anything with alcohol is among the drinks with alcohol ("Crème de
 * cassis" would else be recognised as a cream of the bathroom); other names are the list's to sort. */
function line(model: BrowseModel, { id, name }: Wanted, title: string, dish: string): AddInput {
  const abv = resolveProperty(model.tree, id, 'abv').value ?? 0;
  return {
    name,
    origins: [{ kind: 'recipe', app: 'mixtura', title, dish }],
    ...(abv > 0 && { catalogue: { categoryId: 'alcohol' } }),
  };
}

/** A bottle from Buy Next; `title` is the view's name in the person's language. */
export const buyNextLine = (model: BrowseModel, wanted: Wanted, title: string): AddInput =>
  line(model, wanted, title, BUY_NEXT);

/**
 * What a drink lacks: every required ingredient that is missing and has no substitute at hand, the
 * missing parts of a prepared one included, but nothing that comes from the tap. Empty while
 * nothing is in stock: what is missing is not known then.
 */
export function drinkLacks(model: BrowseModel, specId: string, records: StockRecords): Wanted[] {
  if (!hasStock(model, records)) return [];
  const missing = resultsFor(model, records).get(specId)?.missing ?? [];
  return missing.filter(isBought).map((id) => ({ id, name: model.ingredientName(id) ?? id }));
}

/** The lines of what a drink lacks; every version of the drink is the same drink. */
export const drinkLines = (
  model: BrowseModel,
  wanted: readonly Wanted[],
  drink: { lineageId: string; name: string },
): AddInput[] => wanted.map((w) => line(model, w, drink.name, `drink:${drink.lineageId}`));

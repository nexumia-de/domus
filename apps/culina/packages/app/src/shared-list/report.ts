// What a dish lacks against the stock, read without the shopping list's rules and data: the
// finder's report of a shipped dish (`classicReport`) or of an own one (`dishReport` on the lines
// its page shows, ./own-dish.ts) and the lines that lack (`lackingItems`). The dish page's offer
// counts from here, so main.js carries neither the list package's usual items nor the write (they
// are in the hand-over chunk, ../screens/hand-over/confirm.ts, loaded when the cook opens the
// confirmation; test/build.test.ts). No rule here but `usualIds`: which lines are ticked at first
// when nothing is known of the kitchen.
import { classicReport, dishReport, lackingItems } from '@culina/engine';
import type {
  Amount,
  Classic,
  HouseholdMeasure,
  LackingReport,
  Lang,
  MakeableDish,
} from '@culina/engine';
import { withCatalogue } from '../cook/classic-finder';
import { cookInput, type CookSource } from '../cook/input';
import type { IngredientRecord, StockRecord } from '../records';
import { displayName } from '../shared/names';
import { USUAL_IN_KITCHEN } from '../stock/staples';

/** The kitchen a dish is read against, and the language of the names. */
export interface KitchenInput {
  lang: Lang;
  /** The notebook and the stock, as the finder reads them. */
  source: CookSource;
  catalogue: ReadonlyMap<string, IngredientRecord>;
  today: string;
  /** Only the thing itself, its group or its whole counts as there: no sibling, no substitute. */
  exact?: boolean;
}

export interface ClassicLinesInput extends KitchenInput {
  /** The dish as it is cooked: a frame with the cook's filling (`asChosen`). */
  classic: Classic;
  portions: number;
  /** The cook's choice of filling (`choiceKey`), part of the dish's key; empty for none. */
  choice?: string;
}

export interface OwnLinesInput extends KitchenInput {
  /** The own dish as its page shows it, written out as ingredients (`ownDishLines`). */
  dish: MakeableDish;
}

/** The key of a shipped dish in the list's origin: its id, and the filling where one was chosen. */
export const shippedDishKey = (id: string, choice = ''): string =>
  choice === '' ? `shipped:${id}` : `shipped:${id}#${choice}`;

/**
 * The key of an own dish in the list's origin: its family, so that a later version is the same
 * dish, and the fillings swapped for now (slot index and component id), as `choiceKey` writes them.
 */
export const ownDishKey = (family: string, swapped = ''): string =>
  swapped === '' ? `own:${family}` : `own:${family}#${swapped}`;

export interface DishLack {
  report: LackingReport;
  /** The notebook's and the catalogue's ingredients by id: the names of the lines. */
  byId: ReadonlyMap<string, IngredientRecord>;
}

/** What both reports take of the kitchen, and the ingredients by id. */
const kitchenOf = (input: KitchenInput) => {
  const ingredients = withCatalogue(input.source.ingredients, input.catalogue);
  const base = cookInput({ ...input.source, ingredients }, input.today);
  const exact = input.exact === true;
  return {
    finder: {
      ingredients: base.ingredients,
      stock: base.stock,
      today: base.today,
      ...(base.facts === undefined ? {} : { facts: base.facts }),
      ...(exact || base.substitutes === undefined ? {} : { substitutes: base.substitutes }),
      ...(base.parts === undefined ? {} : { parts: base.parts }),
      ...(exact ? { options: { siblingSubstitution: false } } : {}),
    },
    byId: new Map(ingredients.map((i) => [i.id, i])),
  };
};

/** The finder's report of a shipped dish for some portions; undefined when it cannot be made. */
export const classicLack = (input: ClassicLinesInput): DishLack | undefined => {
  const { finder, byId } = kitchenOf(input);
  const { classic, portions, lang } = input;
  const report = classicReport({ ...finder, classic, portions, lang });
  return report.ok ? { report, byId } : undefined;
};

/** The finder's report of an own dish as its page shows it; undefined when it cannot be made. */
export const ownLack = (input: OwnLinesInput): DishLack | undefined => {
  const { finder, byId } = kitchenOf(input);
  const report = dishReport({ ...finder, dishes: [input.dish] }, input.dish.id);
  return report.ok ? { report, byId } : undefined;
};

/** The name of a line's ingredient or component in the cook's language (the kitchen name first). */
export const lineName =
  (byId: ReadonlyMap<string, IngredientRecord>, lang: Lang) =>
  (ref: { kind: string; id: string }): string => {
    const record = ref.kind === 'ingredient' ? byId.get(ref.id) : undefined;
    return record === undefined ? ref.id : displayName(record, lang);
  };

/**
 * The ingredients a dish lacks with the amount the list would get, written as `lackingLines`
 * writes it (amounts in several units joined by " + "; "" for none): the lines the offer counts
 * and the hand-over writes. Free names (not in the catalogue) are not among them: they lack
 * whatever the stock holds.
 */
export const lackingAmounts = (
  found: DishLack,
  lang: Lang,
  amountText: (amount: Amount, measure?: HouseholdMeasure) => string,
): { id: string; amount: string }[] =>
  lackingItems(found.report, lineName(found.byId, lang)).items.map((i) => ({
    id: i.ref.id,
    amount: i.amounts.map((a) => amountText(a.amount, a.measure)).join(' + '),
  }));

/**
 * For a kitchen the app knows nothing of (no stock): the ids of the lines most kitchens have
 * (`USUAL_IN_KITCHEN`), which the confirmation leaves unticked. The finder says it, asked with
 * those things as the only stock and `exact`: a staple "Flour" stands for the plain flour of a
 * dish, butter does not stand for its lard, nor pepper for saffron.
 * @param lack - The report of the dish against a kitchen (`classicLack`, `ownLack`).
 */
export const usualIds = (
  lack: (kitchen: KitchenInput) => DishLack | undefined,
  kitchen: KitchenInput,
): ReadonlySet<string> => {
  const ids = (found: DishLack | undefined): string[] =>
    found === undefined ? [] : lackingAmounts(found, kitchen.lang, () => '').map((l) => l.id);
  const stock = USUAL_IN_KITCHEN.map((id): StockRecord => ({
    id,
    ref: { kind: 'ingredient', id },
    always: true,
  }));
  const usual = lack({ ...kitchen, source: { ...kitchen.source, stock }, exact: true });
  if (usual === undefined) return new Set();
  const other = new Set(ids(usual));
  return new Set(ids(lack(kitchen)).filter((id) => !other.has(id)));
};

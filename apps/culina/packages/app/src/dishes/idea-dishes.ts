// Which dishes can be an idea for today (docs/behaviour.md, Today's ideas): a dish that is a meal,
// and the courses a chip or the filter asks for. The three lists below are a judgement of the
// project about its shipped dishes, by id; test/idea-dishes.test.ts holds them against the content.
// Pure.
import type { DishEntry } from '../browse/entry';

/** Shipped recipes with a course of their own that are one part of a dish: never an idea. */
export const SINGLE_PARTS: ReadonlySet<string> = new Set([
  'gemuesebruehe',
  'hamburger-patties',
  'impasto-per-pizza',
  'miso-ramen-no-supu',
  'pollo-deshebrado-en-jitomate',
]);

/** Shipped soups that fill nobody: an idea only when a soup is asked for. */
export const LIGHT_SOUPS: ReadonlySet<string> = new Set([
  'milchsuppe',
  'miso-shiru',
  'sopa-de-leche',
  'weisse-mehlsuppe',
]);

/** The start set: shipped dishes most cooks know, for a cook the app knows nothing about yet. */
export const WELL_KNOWN: ReadonlySet<string> = new Set([
  'burger-plate',
  'burrito',
  'chana-masala-plate',
  'crepes',
  'kaeng-phet-kai',
  'kofte-plate',
  'macaroni-and-cheese',
  'maccheroni-alla-bolognese',
  'minestrone',
  'miso-ramen',
  'omelette-fines-herbes',
  'pizza-margherita',
  'quiche-lorraine',
  'ratatouille',
  'risotto',
  'spaghetti-alla-rustica',
  'tacos',
  'tortilla-de-patatas',
]);

/**
 * The shipped dish an entry is or was kept from, for the lists above; none for a variation the cook
 * saved, a dish of its own (`dishOf`): "My cheeseburger" from the patties is a meal.
 */
const shippedId = (e: DishEntry): string | undefined => {
  if (e.origin === 'shipped') return e.id;
  return e.basedOn === undefined ? e.copyOf : undefined;
};

const isIn = (list: ReadonlySet<string>, e: DishEntry): boolean => {
  const id = shippedId(e);
  return id !== undefined && list.has(id);
};

export const isWellKnown = (e: DishEntry): boolean => isIn(WELL_KNOWN, e);

export const isLightSoup = (e: DishEntry): boolean => isIn(LIGHT_SOUPS, e);

/**
 * Whether a dish can be an idea: a main course, a soup that is a meal, or an own dish that states
 * no course (nothing says it is a side dish); every other course only when it is asked for.
 *
 * @param asked - The courses a tapped chip or the dish filter asks for.
 */
export const canBeIdea = (e: DishEntry, asked: ReadonlySet<string>): boolean => {
  if (isIn(SINGLE_PARTS, e)) return false;
  if (e.course === undefined || e.course === 'main' || asked.has(e.course)) return true;
  return e.course === 'soup' && !isLightSoup(e);
};

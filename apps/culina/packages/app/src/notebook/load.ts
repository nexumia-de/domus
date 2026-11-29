// Reads every record of the store into the cache. Used at startup and after an import.
import type { CookedRecord, FavouriteRecord, SkillRecord, VerdictRecord } from '@culina/engine';
import type { Store } from '../store';
import type { ComponentRecord, DishRecord, IngredientRecord, TastingRecord } from '../records';
import { emit, sorted, state } from './state';

export const load = async (store: Store): Promise<boolean> => {
  // Stock is not read here: it is the shared collection of a space (src/shared-stock).
  const [ingredients, components, dishes, tastings, skills, cooked, favourites, verdicts] =
    await Promise.all([
      store.list('ingredients'),
      store.list('components'),
      store.list('dishes'),
      store.list('tastings'),
      store.list('skills'),
      store.list('cooked'),
      store.list('favourites'),
      store.list('verdicts'),
    ]);
  if (!ingredients.ok) return false;
  if (!components.ok || !dishes.ok || !tastings.ok || !skills.ok || !cooked.ok) return false;
  if (!favourites.ok || !verdicts.ok) return false;
  state.ingredients = sorted(ingredients.records as unknown as IngredientRecord[]);
  state.components = sorted(components.records as unknown as ComponentRecord[]);
  state.dishes = sorted(dishes.records as unknown as DishRecord[]);
  state.tastings = tastings.records as unknown as TastingRecord[];
  state.skills = skills.records as unknown as SkillRecord[];
  state.cooked = cooked.records as unknown as CookedRecord[];
  state.favourites = favourites.records as unknown as FavouriteRecord[];
  state.verdicts = verdicts.records as unknown as VerdictRecord[];
  return true;
};

/** Reads the cache again from the store (after an import or its Undo) and tells the screens. */
export const reloadNotebook = async (): Promise<boolean> => {
  if (state.store === undefined) return false;
  const done = await load(state.store);
  emit();
  return done;
};

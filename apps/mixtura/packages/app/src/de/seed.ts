// The built-in data in German: the words of `strings-seed.ts` and the names of `ingredients.json`
// put over the seed after it is loaded, so every screen shows them and none asks for the language.
// Ids, numbers and the names of drinks stay; a word that is missing here stays English. A renamed
// ingredient keeps its English name as `nameEn`, for the search. The user's own records are not
// part of the seed and are never touched. Pure; the native app uses it too (core.ts).
import type { TranslatedIngredient } from '../screens/browse/english-name';
import type { Ingredient } from '../store/types';
import type { Seed, Vocabulary } from '../store/seed';
import ingredientsDe from './ingredients.json';
import { glassesDe, methodsDe, ratioSourceDe, specNotesDe, templatesDe } from './strings-seed';

type Named = Vocabulary['methods'];

interface SlotLike {
  id: string;
  note?: string;
}

const named = (list: Named, words: Readonly<Record<string, string>>): Named =>
  list.map((entry) => ({ ...entry, name: words[entry.id] ?? entry.name }));

const ingredientNames: Readonly<Record<string, string>> = ingredientsDe.names;

function renamed(ingredient: Ingredient): Ingredient | TranslatedIngredient {
  const name = ingredientNames[ingredient.id];
  return name === undefined ? ingredient : { ...ingredient, name, nameEn: ingredient.name };
}

export function seedInGerman(seed: Seed): Seed {
  return {
    ...seed,
    vocabulary: {
      ...seed.vocabulary,
      methods: named(seed.vocabulary.methods, methodsDe),
      glasses: named(seed.vocabulary.glasses, glassesDe),
    },
    ingredients: seed.ingredients.map(renamed),
    specs: seed.specs.map((spec) => {
      const notes = specNotesDe[spec.id];
      return notes === undefined ? spec : { ...spec, notes };
    }),
    templates: seed.templates.map((template) => {
      const words = templatesDe[template.id];
      if (!words) return template;
      const slots = template['slots'] as readonly SlotLike[];
      const source = template['ratioSource'];
      return {
        ...template,
        ...(words.name && { name: words.name }),
        ...(words.notes && { notes: words.notes }),
        ...(typeof source === 'string' && { ratioSource: ratioSourceDe(source) }),
        source: { ...(template['source'] as object), name: words.source },
        slots: slots.map((slot) => ({ ...slot, note: words.slots[slot.id] ?? slot.note })),
      };
    }),
  };
}

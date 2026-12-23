// The built-in data in German: the words of `strings-seed.ts` put over the seed after it is
// loaded, so every screen shows them and none asks for the language. Ids, numbers, drinks and
// ingredients stay; a word that is missing here stays English. The user's own records are not
// part of the seed and are never touched. Pure.
import type { Seed, Vocabulary } from '../store';
import { glassesDe, methodsDe, ratioSourceDe, templatesDe } from './strings-seed';

type Named = Vocabulary['methods'];

interface SlotLike {
  id: string;
  note?: string;
}

const named = (list: Named, words: Readonly<Record<string, string>>): Named =>
  list.map((entry) => ({ ...entry, name: words[entry.id] ?? entry.name }));

export function seedInGerman(seed: Seed): Seed {
  return {
    ...seed,
    vocabulary: {
      ...seed.vocabulary,
      methods: named(seed.vocabulary.methods, methodsDe),
      glasses: named(seed.vocabulary.glasses, glassesDe),
    },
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

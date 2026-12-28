// The household's own words (issue 163) against the shared database in memory: giving, moving and
// taking away a word, what an entry gets, and what the page lists. The clock is injected; a
// browser runs in e2e/words-scenario.mjs.
import { describe, expect, test } from 'vitest';
import { localChange } from '@nexumia-de/hospes';
import { LIST, categoryWordsOf, entriesOf } from '@nexumia-de/list';
import {
  addCategory,
  addToList,
  removeCategory,
  renameCategory,
  setCategoryHidden,
} from '../src/list/actions';
import { categoriesOf } from '../src/list/categories';
import { CATEGORIES, categoryChangesOf } from '../src/list/model';
import { builtInWords, categoryNow, ownWords, removeWord, setWord } from '../src/list/words';
import { deps, now, putSpace } from './helpers';

async function fresh() {
  const d = deps();
  const space = await putSpace(d.store, 's1', 'Home');
  const records = async () => (await d.store.readCollection(space, CATEGORIES)).records;
  const value = async (id: string) =>
    (await records()).find((r) => r.key === id && r.deleted !== true)?.value;
  const state = async () => {
    const all = await records();
    return {
      words: categoryWordsOf(all),
      categories: categoriesOf(categoryChangesOf(all), 'de', 'Ohne Namen'),
      entries: entriesOf((await d.store.readCollection(space, LIST)).records),
    };
  };
  return { d, space, value, state };
}

describe('a word of the household', () => {
  test('sends a new entry to its category, also when an entry of that name was guessed before', async () => {
    const { d, space, state } = await fresh();
    await addToList(d, space, { name: 'Hafermilch' });
    expect(await setWord(d, space, 'drinks', '  Hafer  milch ')).toBe('Hafer milch');
    expect(await setWord(d, space, 'drinks', 'Hafermilch')).toBe('Hafermilch');
    await addToList(d, space, { name: 'Bio-Hafermilch' });
    const { entries } = await state();
    // What was on the list stays where it was.
    expect(entries.map((e) => [e.name, e.categoryId])).toEqual([
      ['Hafermilch', 'dairy'],
      ['Bio-Hafermilch', 'drinks'],
    ]);
  });

  test('given to another category it leaves the first, whose record goes when nothing is left', async () => {
    const { d, space, value } = await fresh();
    await setWord(d, space, 'produce', 'Tofu');
    await setWord(d, space, 'dairy', 'tofu');
    expect(await value('produce')).toBeUndefined();
    expect(await value('dairy')).toEqual({ words: ['tofu'] });
  });

  test('taken away, the built-in words decide again; the name and other fields stay', async () => {
    const { d, space, value } = await fresh();
    await localChange(d.store, space, CATEGORIES, now, () => ({
      put: [{ key: 'produce', value: { name: 'Greens', words: ['Tofu', 'Seitan'], 'x-new': 1 } }],
    }));
    await removeWord(d, space, 'TOFU');
    expect(await value('produce')).toEqual({ name: 'Greens', words: ['Seitan'], 'x-new': 1 });
    await removeWord(d, space, 'Seitan');
    expect(await value('produce')).toEqual({ name: 'Greens', 'x-new': 1 });
  });

  test('is kept when its category is renamed, hidden, shown and named as shipped again', async () => {
    const { d, space, value } = await fresh();
    await setWord(d, space, 'produce', 'Tofu');
    await renameCategory(d, space, 'produce', 'Greens', true);
    await setCategoryHidden(d, space, 'produce', true);
    await setCategoryHidden(d, space, 'produce', false);
    await renameCategory(d, space, 'produce', '', true);
    expect(await value('produce')).toEqual({ words: ['Tofu'] });
  });

  test('without a letter or digit, or for an own category that is gone, nothing is written', async () => {
    const { d, space, value, state } = await fresh();
    expect(await setWord(d, space, 'produce', ' % ')).toBeNull();
    const own = (await addCategory(d, space, 'Garden')) ?? '';
    expect(await setWord(d, space, own, 'Dünger')).toBe('Dünger');
    await removeCategory(d, space, own);
    expect(await setWord(d, space, own, 'Samen')).toBeNull();
    expect(await value(own)).toBeUndefined();
    expect((await state()).words).toEqual([]);
  });
});

describe('a word two devices gave to two categories', () => {
  // Both records are written here in one change, as a sync brings them: the same stamp, so the
  // larger key ("produce") holds the word. A real second device is not involved.
  async function both() {
    const f = await fresh();
    await localChange(f.d.store, f.space, CATEGORIES, now, () => ({
      put: [
        { key: 'frozen', value: { words: ['Tofu'] } },
        { key: 'produce', value: { words: ['Tofu'] } },
      ],
    }));
    const holder = async () => (await f.state()).words.find((c) => c.words.includes('Tofu'));
    expect((await holder())?.categoryId).toBe('produce');
    return { ...f, holder };
  }

  test('stays where it is when the other category is renamed or hidden', async () => {
    const { d, space, value, holder } = await both();
    await renameCategory(d, space, 'frozen', 'Ice', true);
    await setCategoryHidden(d, space, 'frozen', true);
    expect((await holder())?.categoryId).toBe('produce');
    expect(await value('frozen')).toEqual({ name: 'Ice', hidden: true });
  });

  test('is put back by Undo only while no category has it', async () => {
    const { d, space, holder } = await both();
    expect(await setWord(d, space, 'dairy', 'tofu', { ifFree: true })).toBeNull();
    expect((await holder())?.categoryId).toBe('produce');
    await removeWord(d, space, 'Tofu');
    expect(await setWord(d, space, 'dairy', 'Tofu', { ifFree: true })).toBe('Tofu');
  });
});

describe('what the page lists', () => {
  test('a word in a record that is no category is listed under Other, where it can be taken away', async () => {
    const { d, space, state } = await fresh();
    // `hidden: false` is no category record (isCategoryValue), as another version might write it.
    await localChange(d.store, space, CATEGORIES, now, () => ({
      put: [{ key: 'garden', value: { hidden: false, words: ['Dünger'] } }],
    }));
    const s = await state();
    expect(ownWords(s.words, s.categories).map((w) => [w.word, w.category.id])).toEqual([
      ['Dünger', 'other'],
    ]);
    expect(categoryNow('Dünger', s, s.categories)?.id).toBe('other');
  });

  test('own words by category, then by name; a built-in word the household took is not listed as one', async () => {
    const { d, space, state } = await fresh();
    await setWord(d, space, 'drinks', 'Hafermilch');
    await setWord(d, space, 'produce', 'Tofu');
    await setWord(d, space, 'produce', 'Äpfel rot');
    const { words, categories } = await state();
    expect(ownWords(words, categories).map((w) => [w.word, w.category.id])).toEqual([
      ['Äpfel rot', 'produce'],
      ['Tofu', 'produce'],
      ['Hafermilch', 'drinks'],
    ]);
    const builtIn = builtInWords(words, categories, 'de');
    expect(builtIn.find((b) => b.category.id === 'dairy')?.words).toContain('Milch');
    expect(builtIn.flatMap((b) => b.words)).not.toContain('Hafermilch');
    expect(builtIn.some((b) => b.category.id === 'other')).toBe(false);
  });

  test('where a name goes now: by rule 4, a hidden category reads as the last', async () => {
    const { d, space, state } = await fresh();
    const at = async (name: string) => {
      const s = await state();
      return categoryNow(name, s, s.categories)?.id;
    };
    expect(await at('Vollmilch')).toBe('dairy');
    expect(await at('Xyz')).toBe('other');
    expect(await at(' ')).toBeUndefined();
    await setCategoryHidden(d, space, 'dairy', true);
    expect(await at('Vollmilch')).toBe('other');
  });
});

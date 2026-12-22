// The household's own words (docs/rules.md#words-of-the-household): reading them from records any
// device may have written, and what is tried first. The rule's worked examples are vectors.
import { describe, expect, test } from 'vitest';
import { categoryWordsOf, planAdds, recognise, usualCategory, wordKey } from '../src/index';

const record = (key: string, value: unknown, updatedAt = '2026-12-01T08:00:00.000Z') => ({
  key,
  updatedAt,
  value,
});

describe('categoryWordsOf', () => {
  test('reads the words of live records and leaves out what is no word', () => {
    expect(
      categoryWordsOf([
        record('dairy', { name: 'Fridge', words: ['Tofu', 7, ' ', '%', 'tofu'] }),
        record('fish', { hidden: true }),
        record('meat', { words: 'Tofu' }),
        record('pets', null),
        { key: 'own', updatedAt: '2026-12-01T09:00:00.000Z', deleted: true },
      ]),
    ).toEqual([{ categoryId: 'dairy', words: ['Tofu'] }]);
  });

  test('a word two devices gave to two categories is the later one’s, in any order of the records', () => {
    const early = record('dairy', { words: ['Tofu', 'Quark'] }, '2026-12-01T08:00:00.000Z');
    const late = record('produce', { words: ['tofu'] }, '2026-12-01T09:00:00.000Z');
    const byId = (all: ReturnType<typeof categoryWordsOf>) =>
      [...all].sort((a, b) => (a.categoryId < b.categoryId ? -1 : 1));
    const expected = [
      { categoryId: 'dairy', words: ['Quark'] },
      { categoryId: 'produce', words: ['tofu'] },
    ];
    expect(byId(categoryWordsOf([early, late]))).toEqual(expected);
    expect(byId(categoryWordsOf([late, early]))).toEqual(expected);
  });
});

describe('recognise', () => {
  const words = [{ categoryId: 'drinks', words: ['Milch', 'Ei', 'Kalte Ente'] }];

  test('says whether a word of the household decided', () => {
    expect(recognise('Vollmilch', words)).toEqual({ categoryId: 'drinks', own: true });
    expect(recognise('Brot', words)).toEqual({ categoryId: 'bakery', own: false });
    expect(recognise('Xyz', words)).toBeUndefined();
  });

  test('a word of several words is found as a run; one under four letters only as a whole word', () => {
    expect(recognise('kalte  ente, 2 Flaschen', words)?.categoryId).toBe('drinks');
    expect(recognise('1 Ei', words)?.categoryId).toBe('drinks');
    expect(recognise('Allerlei', words)).toBeUndefined();
  });

  test('without words it is the usual items alone', () => {
    expect(usualCategory('Vollmilch')).toBe('dairy');
    expect(recognise('Vollmilch')).toEqual({ categoryId: 'dairy', own: false });
  });

  test('a word without a letter or a digit has no key and matches nothing', () => {
    expect(wordKey(' %! ')).toBe('');
    expect(recognise('%', [{ categoryId: 'drinks', words: ['%'] }])).toBeUndefined();
  });
});

test('planAdds gives each line the category of the household’s words', () => {
  let id = 0;
  const { plans } = planAdds([], [{ name: 'Räuchertofu' }, { name: 'Brot' }], {
    now: () => '2026-12-01T08:00:00.000Z',
    newId: () => `e${++id}`,
    words: [{ categoryId: 'produce', words: ['Tofu'] }],
  });
  expect(plans.map((plan) => plan?.entry.categoryId)).toEqual(['produce', 'bakery']);
});

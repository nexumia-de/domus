// The texts of the native app: German has every text English has, no more, and the
// helper that joins ingredient names does not depend on a language.
import { trailingPeriods } from '@nexumia-de/gjs/periods';
import { expect, test } from 'vitest';
import { joinNames, textsDe, textsEn } from '../src/strings';

const shape = (value: unknown): unknown =>
  typeof value === 'function'
    ? 'function'
    : value !== null && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)]))
      : 'text';

test('German and English have the same texts', () => {
  expect(shape(textsDe)).toEqual(shape(textsEn));
});

test('no text is empty', () => {
  const empty = (value: unknown): boolean =>
    typeof value === 'string'
      ? value.trim() === ''
      : value !== null && typeof value === 'object' && Object.values(value).some(empty);
  expect(empty(textsEn)).toBe(false);
  expect(empty(textsDe)).toBe(false);
});

test('texts with a number or a name give the same placeholders in both languages', () => {
  expect(textsEn.drinks.tagMissingMany(3)).toContain('3');
  expect(textsDe.drinks.tagMissingMany(3)).toContain('3');
  expect(textsEn.drinks.tagMissingOne('Gin')).toContain('Gin');
  expect(textsDe.drinks.tagMissingOne('Gin')).toContain('Gin');
  expect(textsEn.bottles.count(2, 5)).toMatch(/2.*5/);
  expect(textsDe.bottles.count(2, 5)).toMatch(/2.*5/);
});

test('one bottle is counted in the singular, two in the plural', () => {
  expect(textsEn.bottles.cleared(1)).toBe('Cleared 1 mark');
  expect(textsEn.bottles.cleared(2)).toBe('Cleared 2 marks');
  expect(textsDe.bottles.cleared(1)).toBe('1 Markierung entfernt');
  expect(textsDe.bottles.cleared(2)).toBe('2 Markierungen entfernt');
  expect(textsEn.bottles.more(1)).toBe('1 more matches. Narrow the search.');
  expect(textsEn.bottles.more(2)).toBe('2 more match. Narrow the search.');
  expect(textsDe.bottles.more(1)).toBe('1 weitere passt. Die Suche eingrenzen.');
  expect(textsDe.bottles.more(2)).toBe('2 weitere passen. Die Suche eingrenzen.');
});

test('names are joined and the rest is counted', () => {
  expect(joinNames(['Gin', 'Campari'])).toBe('Gin, Campari');
  expect(joinNames(['a', 'b', 'c', 'd'])).toBe('a, b, c, d');
  expect(joinNames(['a', 'b', 'c', 'd', 'e', 'f'])).toBe('a, b, c, d +2');
  expect(joinNames([])).toBe('');
});

test('the status words answer every failure code of a sync cycle in both languages', () => {
  for (const code of ['unauthorised', 'not-found', 'unreachable', 'blocked', 'conflict', 'other']) {
    expect(textsEn.status.failures).toHaveProperty(code);
    expect(textsDe.status.failures).toHaveProperty(code);
  }
});

test('no text of one sentence ends with a period (P8)', () => {
  expect(trailingPeriods(textsEn)).toEqual([]);
  expect(trailingPeriods(textsDe)).toEqual([]);
});

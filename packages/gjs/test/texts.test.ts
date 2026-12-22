// The shared texts: both languages have every key, and the words around a count read right.
import { expect, test } from 'vitest';
import { feedbackDe, feedbackEn } from '@nexumia-de/hospes';
import { hasTrailingPeriod, trailingPeriods } from '../src/periods';
import { sharedDe, sharedEn } from '../src/texts';

const keys = (value: unknown, prefix = ''): string[] =>
  typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, inner]) => keys(inner, `${prefix}${key}.`))
    : [prefix];

test('English and German have the same keys', () => {
  expect(keys(sharedDe)).toEqual(keys(sharedEn));
});

test('the functions take the same arguments in both languages', () => {
  expect(sharedEn.join.joined('Home')).toBe('Joined Home');
  expect(sharedDe.join.joined('Zuhause')).toBe('Zuhause beigetreten');
  expect(sharedEn.status.minutes(5)).toBe('5 min ago');
  expect(sharedDe.status.minutes(5)).toBe('vor 5 Min.');
});

test('no text of one sentence ends with a period (P8); "Min." and "Std." are abbreviations', () => {
  expect(trailingPeriods(sharedEn)).toEqual([]);
  expect(trailingPeriods(sharedDe)).toEqual([]);
});

test('trailingPeriods finds one sentence with a period, also from a function, and nothing else', () => {
  const texts = {
    toast: (name: string) => `Joined ${name}.`,
    hint: 'Try another word.',
    two: 'A space is a household. Each has its own list.',
    notice: 'Ingredients: USDA.\n\nDishes follow their sources.',
    title: 'Try Again',
    more: 'Wait…',
    ago: (n: number) => `vor ${n} Min.`,
  };
  expect(trailingPeriods(texts)).toEqual(['toast', 'hint']);
});

test('the report dialog, whose words the web apps share, has none either', () => {
  expect(trailingPeriods(feedbackEn)).toEqual([]);
  expect(trailingPeriods(feedbackDe)).toEqual([]);
});

test('an initial begins no second sentence; an abbreviation and an ellipsis keep their period', () => {
  expect(hasTrailingPeriod('After E. Smith, The Book (1907).')).toBe(true);
  expect(hasTrailingPeriod('Cold from the fridge. Cut it small.')).toBe(false);
  expect(hasTrailingPeriod('30 bis 40 Sek.')).toBe(false);
  expect(hasTrailingPeriod('Wait...')).toBe(false);
});

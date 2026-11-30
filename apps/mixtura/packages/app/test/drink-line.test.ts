// The second line of a drink's row (drinks list and family list).
import { expect, test } from 'vitest';
import { drinkLine } from '../src/screens/browse/drink-line';

test('template and ABV', () => {
  expect(drinkLine('Sour', 15.4)).toBe('Sour · 15 % ABV');
});

test('a drink without a template leaves the template out', () => {
  expect(drinkLine(undefined, 15.4)).toBe('15 % ABV');
  expect(drinkLine(undefined, undefined)).toBe('No ABV figure');
});

test('the alcohol class follows, an absent one adds nothing', () => {
  expect(drinkLine(undefined, 8, 'Low ABV')).toBe('8 % ABV · Low ABV');
  expect(drinkLine('Highball', 8, undefined)).toBe('Highball · 8 % ABV');
});

// How a long amount is broken into lines (issue 174). The amounts are those of the shipped dishes
// for two and three persons. Where the names then stand is measured in GTK by `npm run interact`.
import { describe, expect, it } from 'vitest';
import { amountLines } from '../src/amount-lines';

describe('the lines of an amount', () => {
  it('keeps a short amount, and none, as it is', () => {
    for (const amount of ['', '300 g', '½ tbsp', '10 cloves', 'to taste'])
      expect(amountLines(amount)).toEqual([amount]);
  });

  it('never parts a number from its unit, nor what is in brackets', () => {
    expect(amountLines('¼ tsp (0.6 ml)')).toEqual(['¼ tsp', '(0.6 ml)']);
    expect(amountLines('1½ EL (17 ml)')).toEqual(['1½ EL', '(17 ml)']);
    expect(amountLines('748 g to 935 g')).toEqual(['748 g to', '935 g']);
    expect(amountLines('1123 g bis 1403 g')).toEqual(['1123 g bis', '1403 g']);
    expect(amountLines('½ Stück bis 1 Stück')).toEqual(['½ Stück bis', '1 Stück']);
    expect(amountLines('4½ Stück bis 5½ Stück')).toEqual(['4½ Stück bis', '5½ Stück']);
  });

  it('breaks words, and keeps a longer one whole', () => {
    expect(amountLines('nach Geschmack')).toEqual(['nach', 'Geschmack']);
    expect(amountLines('Messerspitzen')).toEqual(['Messerspitzen']);
  });
});

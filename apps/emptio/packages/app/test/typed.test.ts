// What Add makes of the add field and the amount beside it (src/list/typed.ts); how an amount is
// read is the engine's rule, pinned by its vectors `split-amount`.
import { describe, expect, it } from 'vitest';
import { typedEntry } from '../src/list/typed';

describe('typedEntry', () => {
  it('reads the amount in front of the name while nobody wrote one', () => {
    expect(typedEntry('2 kg potatoes', { text: '', own: false }, [])).toEqual({
      name: 'potatoes',
      amount: '2 kg',
    });
    // The field shows what was read for the text before this letter.
    expect(typedEntry('2 potatoes', { text: '2 kg', own: false }, [])).toEqual({
      name: 'potatoes',
      amount: '2',
    });
  });

  it('takes the amount a person wrote over the one read', () => {
    expect(typedEntry('2 kg potatoes', { text: ' 3 kg ', own: true }, [])).toEqual({
      name: 'potatoes',
      amount: '3 kg',
    });
    expect(typedEntry('potatoes', { text: '3 kg', own: true }, [])).toEqual({
      name: 'potatoes',
      amount: '3 kg',
    });
  });

  it('keeps the name as typed when the person cleared the amount', () => {
    expect(typedEntry(' 3x lemon soap ', { text: '', own: true }, [])).toEqual({
      name: '3x lemon soap',
    });
  });

  it('knows the household’s own entries: a number alone before one of them is an amount', () => {
    const field = { text: '', own: false };
    expect(typedEntry('2 blue pens', field, [])).toEqual({ name: '2 blue pens' });
    expect(typedEntry('2 blue pens', field, [{ name: 'Blue pens' }])).toEqual({
      name: 'blue pens',
      amount: '2',
    });
  });
});

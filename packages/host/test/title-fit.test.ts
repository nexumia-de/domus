// Where a title's word may be divided. That a title is fitted to its width is checked in the apps'
// browser checks (Chromium only), with testing/title.mjs.
import { describe, expect, test } from 'vitest';
import { longWords, softHyphens } from '../src/frame/title-fit';

const shown = (word: string): string => softHyphens(word).replaceAll('\u00ad', '-');

describe('softHyphens', () => {
  test('before the last consonant in front of a vowel', () => {
    expect(shown('Mayonnaise')).toBe('Mayon-naise');
    expect(shown('Guacamole')).toBe('Gua-ca-mole');
    expect(shown('Einstellungen')).toBe('Eins-tel-lun-gen');
    expect(shown("Humuhumunukunukuapua'a")).toBe("Humu-hu-mu-nu-ku-nu-kua-pua'a");
  });
  test('letters of one sound stay together', () => {
    expect(shown('Kitchenette')).toBe('Kit-che-nette');
    expect(shown('Taschenmesser')).toBe('Taschen-mes-ser');
  });
  test('three letters stay on each side, a short word stays whole', () => {
    expect(shown('Tomate')).toBe('Tomate');
    expect(shown('Reis')).toBe('Reis');
  });
  test('nothing but soft hyphens is added', () => {
    for (const word of ['Canchànchara', 'Hähnchenspieße', "Shepherd's", 'Xyzzyx'])
      expect(softHyphens(word).replaceAll('\u00ad', '')).toBe(word);
  });
});

describe('longWords', () => {
  test('the longest first, each once, words of under six letters not at all', () => {
    expect(longWords('Riff on Canchànchara (Canchànchara), family')).toEqual([
      'Canchànchara',
      'family',
    ]);
    expect(longWords('Reis mit Ei')).toEqual([]);
  });
});

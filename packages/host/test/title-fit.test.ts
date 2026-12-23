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
    expect(shown("Humuhumunukunukuapua'a")).toBe("Hu-mu-hu-mu-nu-ku-nu-kua-pua'a");
  });
  test('letters of one sound stay together', () => {
    expect(shown('Kitchenette')).toBe('Kit-che-nette');
    expect(shown('Taschenmesser')).toBe('Ta-schen-mes-ser');
    expect(shown('Backlash')).toBe('Back-lash');
  });
  test('a pair that starts a syllable stays together', () => {
    expect(shown('Sauerbraten')).toBe('Sauer-bra-ten');
    expect(shown('Gemüsebrühe')).toBe('Ge-mü-se-brühe');
    expect(shown('Hackfleisch')).toBe('Hack-fleisch');
    expect(shown('Scrambled')).toBe('Scram-bled');
  });
  test('two letters stay before, three after, a short word stays whole', () => {
    expect(shown('Tomate')).toBe('To-mate');
    expect(shown('Abend')).toBe('Abend');
    expect(shown('Reis')).toBe('Reis');
  });
  test('nothing but soft hyphens is added', () => {
    for (const word of ['Canchànchara', 'Hähnchenspieße', "Shepherd's", 'Xyzzyx'])
      expect(softHyphens(word).replaceAll('\u00ad', '')).toBe(word);
  });
});

describe('longWords', () => {
  test('the longest first, each once, words of under five letters not at all', () => {
    expect(longWords('Riff on Canchànchara (Canchànchara), family')).toEqual([
      'Canchànchara',
      'family',
    ]);
    expect(longWords('Reis mit Ei')).toEqual([]);
  });
});

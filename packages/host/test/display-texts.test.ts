// The words of the theme and the language that every web app shows (docs/design.md#copy). The
// segmented buttons and the navigation are DOM and checked in the apps' browser checks.
import { describe, expect, test } from 'vitest';
import { LANG_CHOICES, THEME_CHOICES, displayDe, displayEn } from '../src/frame/display-texts';

describe('display texts', () => {
  test('the theme reads Follow device / Light / Dark, in German Wie das Gerät / Hell / Dunkel', () => {
    expect(THEME_CHOICES.map((choice) => displayEn.themes[choice])).toEqual([
      'Follow device',
      'Light',
      'Dark',
    ]);
    expect(THEME_CHOICES.map((choice) => displayDe.themes[choice])).toEqual([
      'Wie das Gerät',
      'Hell',
      'Dunkel',
    ]);
  });

  test('a language is named in its own language, following the device first', () => {
    expect(LANG_CHOICES.map((choice) => displayEn.langs[choice])).toEqual([
      'Follow device',
      'English',
      'Deutsch',
    ]);
    expect(LANG_CHOICES.map((choice) => displayDe.langs[choice])).toEqual([
      'Wie das Gerät',
      'English',
      'Deutsch',
    ]);
  });
});

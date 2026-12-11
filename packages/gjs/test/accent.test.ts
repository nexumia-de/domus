// The accent stylesheet: both ways libadwaita reads it, and no colour white text is hard to read on.
import { expect, test } from 'vitest';
import { accentCss, contrast } from '../src/accent';

test('sets the named colours and the variables, white on the accent', () => {
  expect(accentCss('#1F6B4A')).toBe(
    [
      '@define-color accent_bg_color #1f6b4a;',
      '@define-color accent_fg_color #ffffff;',
      '* { --accent-bg-color: #1f6b4a; --accent-fg-color: #ffffff; }',
      '',
    ].join('\n'),
  );
});

test("the three apps' accents carry white text at 4.5 : 1 or more", () => {
  // Emptio's green, Mixtura's copper, Culina's beet (root docs/design.md).
  expect(contrast('#1f6b4a', '#ffffff')).toBeCloseTo(6.44, 2);
  expect(contrast('#9a4a12', '#ffffff')).toBeCloseTo(6.25, 2);
  expect(contrast('#a02b45', '#ffffff')).toBeCloseTo(7.18, 2);
  for (const colour of ['#1f6b4a', '#9a4a12', '#a02b45'])
    expect(() => accentCss(colour)).not.toThrow();
});

test('contrast is the same either way round and 21 for black on white', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
  expect(contrast('#ffffff', '#1f6b4a')).toBe(contrast('#1f6b4a', '#ffffff'));
});

test('refuses a colour that is not #rrggbb or too light for white text', () => {
  expect(() => accentCss('green')).toThrow(/not #rrggbb/);
  expect(() => accentCss('#1f6b4')).toThrow(/not #rrggbb/);
  // libadwaita's own blue 3 (#62a0ea) is about 2.7 : 1 with white.
  expect(() => accentCss('#62a0ea')).toThrow(/below 4.5/);
});

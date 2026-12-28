import { describe, expect, test } from 'vitest';
import { parseLangChoice, resolveLang } from '../src';

describe('the language of an app', () => {
  test('follows the first language of the device, German or else English', () => {
    expect(resolveLang('device', ['de-AT', 'en'])).toBe('de');
    expect(resolveLang('device', ['DE'])).toBe('de');
    expect(resolveLang('device', ['en-GB', 'de'])).toBe('en');
    expect(resolveLang('device', ['den'])).toBe('en');
    expect(resolveLang('device', [])).toBe('en');
  });

  test('a choice wins over the device', () => {
    expect(resolveLang('de', ['en'])).toBe('de');
    expect(resolveLang('en', ['de'])).toBe('en');
  });

  test('anything unknown means Follow device', () => {
    expect(parseLangChoice('de')).toBe('de');
    expect(parseLangChoice('fr')).toBe('device');
    expect(parseLangChoice(null)).toBe('device');
  });
});
